"""NeverKnown impact boundaries. No GitHub API or release authority."""

import json
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import dependency_delta as reader


ROOT = Path(__file__).resolve().parents[1]
BASE, HEAD = "a" * 40, "b" * 40


def compare(files):
    def snapshot(command, *args):
        if command == "diff":
            return "".join(path + "\0" for path in files)
        if command == "ls-tree":
            return "100644 blob fixture"
        assert command == "show"
        revision, path = args[0].split(":")
        return files[path][revision == HEAD]

    with patch.object(reader, "git", snapshot):
        return reader.dependency_delta(BASE, HEAD)


class DependencyDeltaTests(unittest.TestCase):
    def test_stages_are_distinct_shipping_inputs(self):
        original = (ROOT / "Dockerfile").read_text()
        for key, value in reader.docker_inputs(original)[1].items():
            replacement = value.split("@")[0] + "@sha256:" + "1" * 64
            updated = original.replace(value, replacement)
            self.assertEqual(compare({"Dockerfile": (original, updated)}),
                             [[*key, value, replacement]])
            with self.assertRaises(ValueError):
                compare({"Dockerfile": (original, updated + "\nRUN true\n")})

    def test_only_known_dev_tooling_returns_an_empty_list(self):
        version = json.loads((ROOT / "package.json").read_text())["devDependencies"]["prettier"]
        files = {}
        for path in ("package.json", "package-lock.json"):
            text = (ROOT / path).read_text()
            files[path] = (text, text.replace(version, version + "-fixture"))
        self.assertEqual(compare(files), [])
        before, after = files["package-lock.json"]
        lock = json.loads(after)
        lock["packages"]["node_modules/prettier"]["dev"] = False
        files["package-lock.json"] = (before, json.dumps(lock))
        with self.assertRaises(ValueError):
            compare(files)

    def test_historical_prettier_only_updates(self):
        files = {}
        for path in ("package.json", "package-lock.json"):
            data = json.loads((ROOT / path).read_text())
            root = data
            if "packages" in data:
                root = data["packages"][""]
                del data["packages"]["node_modules/playwright-core"]
            del root["devDependencies"]["playwright-core"]
            version = root["devDependencies"]["prettier"]
            text = json.dumps(data)
            files[path] = (text, text.replace(version, version + "-fixture"))
        self.assertEqual(compare(files), [])
        lock = json.loads(files["package-lock.json"][1])
        lock["packages"]["node_modules/playwright-core"] = {"dev": True}
        with self.assertRaises(ValueError):
            reader.tooling_manifest("package-lock.json", json.dumps(lock))

    def test_unknown_and_product_inputs_hold(self):
        for path in ("dist/app.mjs", "docker/go.mod", ".github/workflows/verify.yml", ".dockerignore"):
            with self.subTest(path=path), self.assertRaises(ValueError):
                compare({path: ("before", "after")})
        with self.assertRaises(ValueError):
            compare({})
