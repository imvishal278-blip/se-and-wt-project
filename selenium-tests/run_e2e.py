"""
Single-command E2E runner:
1. Allocates dedicated free ports for Express + MongoDB and Vite React (defaulting to 5050 / 5175 if free).
2. Starts a fresh isolated stack so tests always run against the SDG 4 & 9 Portal.
3. Runs the Selenium 4 + pytest Page Object Model suite.
4. Generates a self-contained HTML report at selenium-tests/reports/report.html.
5. Shuts down child processes cleanly on exit.
"""

import argparse
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
TESTS_DIR = Path(__file__).resolve().parent
REPORT_PATH = TESTS_DIR / "reports" / "report.html"


def is_port_free(port: int) -> bool:
    for family, addr in [(socket.AF_INET, "127.0.0.1"), (socket.AF_INET6, "::1")]:
        try:
            with socket.socket(family, socket.SOCK_STREAM) as s:
                s.bind((addr, port))
        except OSError:
            return False
    return True


def find_free_port(preferred: int) -> int:
    if is_port_free(preferred):
        return preferred
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_until_backend_ready(port: int, timeout_sec: int = 120):
    url = f"http://127.0.0.1:{port}/api/health"
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        try:
            r = requests.get(url, timeout=1.5)
            if r.status_code == 200 and r.json().get("service") == "sdg-student-project-portal-api":
                print(f"[e2e] Backend API is ready at {url}")
                return
        except Exception:
            pass
        time.sleep(1)
    raise RuntimeError(f"Timed out waiting for Backend API at {url}")


def wait_until_frontend_ready(port: int, timeout_sec: int = 60):
    url = f"http://127.0.0.1:{port}"
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        try:
            r = requests.get(url, timeout=1.5)
            if r.status_code == 200 and "Student Project Showcase" in r.text:
                print(f"[e2e] React Frontend is ready at {url}")
                return
        except Exception:
            pass
        time.sleep(1)
    raise RuntimeError(f"Timed out waiting for React Frontend at {url}")


def terminate_tree(proc: subprocess.Popen):
    if proc.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    else:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


def main():
    parser = argparse.ArgumentParser(description="Run SDG Portal Selenium E2E suite")
    parser.add_argument("--browser", choices=["chrome", "edge"], default="chrome")
    parser.add_argument("--headed", action="store_true", help="Launch visible browser window")
    args = parser.parse_args()

    api_port = find_free_port(5050)
    ui_port = find_free_port(5175)
    base_url = f"http://127.0.0.1:{ui_port}"

    spawned = []
    try:
        REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
        server_log = open(REPORT_PATH.parent / "server.log", "w", encoding="utf-8")
        client_log = open(REPORT_PATH.parent / "client.log", "w", encoding="utf-8")

        server_env = os.environ.copy()
        server_env["PORT"] = str(api_port)
        server_env["CLIENT_ORIGIN"] = base_url

        print(f"[e2e] Starting Express + MongoDB backend on :{api_port}...")
        server_proc = subprocess.Popen(
            ["node", "src/index.js"],
            cwd=str(ROOT / "server"),
            env=server_env,
            stdout=server_log,
            stderr=subprocess.STDOUT,
        )
        spawned.append(("server", server_proc))
        wait_until_backend_ready(api_port, timeout_sec=120)

        client_env = os.environ.copy()
        client_env["VITE_PORT"] = str(ui_port)
        client_env["VITE_API_TARGET"] = f"http://127.0.0.1:{api_port}"

        npm_bin = "npm.cmd" if os.name == "nt" else "npm"
        print("[e2e] Building production React bundle...")
        build_res = subprocess.run([npm_bin, "run", "build"], cwd=str(ROOT / "client"), env=client_env)
        if build_res.returncode != 0:
            raise RuntimeError("Client build failed.")

        print(f"[e2e] Starting React Vite preview server on :{ui_port}...")
        client_proc = subprocess.Popen(
            [npm_bin, "run", "preview", "--", "--host", "127.0.0.1", "--port", str(ui_port), "--strictPort"],
            cwd=str(ROOT / "client"),
            env=client_env,
            stdout=client_log,
            stderr=subprocess.STDOUT,
        )
        spawned.append(("client", client_proc))
        wait_until_frontend_ready(ui_port, timeout_sec=60)

        REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
        venv_python = TESTS_DIR / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
        py_exe = str(venv_python) if venv_python.exists() else sys.executable

        cmd = [
            py_exe,
            "-m",
            "pytest",
            f"--browser={args.browser}",
            f"--base-url={base_url}",
            f"--html={REPORT_PATH}",
            "--self-contained-html",
        ]
        if args.headed:
            cmd.append("--headed")

        print(f"[e2e] Executing: {' '.join(cmd)}")
        result = subprocess.run(cmd, cwd=str(TESTS_DIR))
        print(f"[e2e] HTML Report saved to: {REPORT_PATH}")
        sys.exit(result.returncode)
    finally:
        for name, proc in spawned:
            print(f"[e2e] Stopping {name}...")
            terminate_tree(proc)


if __name__ == "__main__":
    main()
