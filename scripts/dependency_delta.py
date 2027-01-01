"""Read NeverKnown dependency impact from immutable Git trees. No release authority."""

import json
import re
import subprocess


def git(*args):
    return subprocess.check_output(["git", *args]).decode()


def docker_inputs(text):
    inputs = {}
    for scope, package, prefix, suffix in (
        ("build", "golang", "FROM --platform=$BUILDPLATFORM ", " AS build"),
        ("runtime", "gcr.io/distroless/static-debian13", "FROM ", ""),
    ):
        pattern = re.escape(prefix + package + ":") + r"([\w.-]+@sha256:[a-f0-9]{64})" + suffix
        stage = re.compile("^" + pattern + "$", re.MULTILINE)
        matches = stage.findall(text)
        if len(matches) != 1:
            raise ValueError("Unexpected container stage")
        inputs[scope, package] = matches[0]
        text = stage.sub(prefix + package + suffix, text)
    return text, inputs


DEV_TOOL_SETS = ({"prettier"}, {"prettier", "playwright-core"})


def tooling_manifest(name, text):
    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError("Invalid package manifest")
    if name == "package-lock.json":
        packages = data.pop("packages")
        if not isinstance(packages, dict):
            raise ValueError("Invalid lockfile")
        root = packages.pop("")
        if any(not isinstance(entry, dict) or entry.get("dev") is not True for entry in packages.values()):
            raise ValueError("Review non-development packages")
        data["root"] = root
    else:
        root = data
    if not isinstance(root, dict) or not isinstance(root.get("devDependencies"), dict):
        raise ValueError("Missing development tools")
    tools = set(root["devDependencies"])
    if tools not in DEV_TOOL_SETS:
        raise ValueError("Review changed tooling scope")
    if name == "package-lock.json" and set(packages) != {"node_modules/" + tool for tool in tools}:
        raise ValueError("Review changed lockfile scope")
    root["devDependencies"] = sorted(tools)
    return data


def dependency_delta(start, end):
    """Only pinned FROM updates or known development-only changes are automatic."""
    for sha in (start, end):
        if not re.fullmatch("[0-9a-f]{40}", sha):
            raise ValueError("Expected an immutable commit")
    paths = git("diff", "--no-renames", "--name-only", "-z", start, end).split("\0")[:-1]
    if set(paths) not in ({"Dockerfile"}, {"package.json", "package-lock.json"}):
        raise ValueError("Review empty, mixed or unsupported dependency changes")
    delta = []
    for path in paths:
        for sha in (start, end):
            if not git("ls-tree", sha, "--", path).startswith("100644 blob "):
                raise ValueError("Expected a regular tracked input")
        before, after = (git("show", f"{sha}:{path}") for sha in (start, end))
        if path == "Dockerfile":
            old, a = docker_inputs(before)
            new, b = docker_inputs(after)
            if old != new or a == b:
                raise ValueError("Review container build changes")
            delta = [[*key, value, b[key]] for key, value in a.items() if value != b[key]]
        elif tooling_manifest(path, before) != tooling_manifest(path, after):
            raise ValueError("Review package metadata changes")
    return delta
