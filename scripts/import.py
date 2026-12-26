"""Run the shared multi-stage importer from the repository root."""
from pathlib import Path
from runpy import run_path

state = run_path(str(Path(__file__).resolve().parents[1] / "course/importer.py"))
lectures, docs = state["lectures"], state["docs"]
