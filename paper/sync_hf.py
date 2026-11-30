"""Sync this folder to a Hugging Face dataset repo.

usage (PowerShell):  $env:HF_TOKEN = "<write token>"; python sync_hf.py [--repo NAME] [--public]

Creates the repo if needed (private unless --public; an existing repo keeps its visibility),
uploads every file except build logs and .aris/, and deletes remote files that no longer
exist locally. The token is read from HF_TOKEN and is never written to disk.
"""
import argparse
import os
import sys
from pathlib import Path

from huggingface_hub import HfApi

HERE = Path(__file__).resolve().parent
IGNORE = ["build.log", "*.blg", "*.aux", "*.bbl", "*.log", "*.out", "*.synctex.gz",
          ".aris/*", "**/__pycache__/*", "*.pyc"]

p = argparse.ArgumentParser()
p.add_argument("--repo", default="cascades-one-models-agents-survey")
p.add_argument("--public", action="store_true", help="make the repo public when creating it")
a = p.parse_args()

token = os.environ.get("HF_TOKEN")
if not token:
    sys.exit("Set HF_TOKEN to a Hugging Face token with write access.")
api = HfApi(token=token)
user = api.whoami()["name"]
repo_id = a.repo if "/" in a.repo else f"{user}/{a.repo}"

api.create_repo(repo_id, repo_type="dataset", private=not a.public, exist_ok=True)
commit = api.upload_folder(folder_path=HERE, repo_id=repo_id, repo_type="dataset",
                           ignore_patterns=IGNORE, delete_patterns="*",
                           commit_message="Sync survey source")
info = api.dataset_info(repo_id)
files = api.list_repo_files(repo_id, repo_type="dataset")
print(f"repo: https://huggingface.co/datasets/{repo_id}")
print(f"private: {info.private}  files: {len(files)}  commit: {commit.oid[:10]}")
