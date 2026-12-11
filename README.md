# Forever Jukebox for Omarchy

An Omarchy bar widget by yeco that analyzes local audio and remixes playback by
jumping between similar beats. Its panel shows the branching graph and provides
playback, pause, stop, and skip controls. Audio analysis and playback run locally.

## Requirements

- Omarchy 4.5 with Quickshell on x86-64 Linux
- System Python, Python 3.11 for the engine, Git, Node.js, FFmpeg and PipeWire
- [uv](https://docs.astral.sh/uv/) for the engine virtual environment

## Install

Clone the widget without activating it yet.

```bash
omarchy plugin add https://github.com/yecos/forever-jukebox-omarchy.git
```

Run the commands below in Bash. They install a pinned release of the upstream
analysis code and the Python packages listed in `requirements-engine.txt`.
Skip the engine setup if you already have a working engine at this path.

```bash
plugin_dir="$HOME/.config/omarchy/plugins/yeco.forever-jukebox"
engine_dir="${XDG_DATA_HOME:-$HOME/.local/share}/omarchy-forever-jukebox/engine"
(
  set -e
  test ! -e "$engine_dir"
  source_dir=$(mktemp -d)
  trap 'rm -rf -- "$source_dir"' EXIT
  git -C "$source_dir" init -q
  git -C "$source_dir" fetch --depth 1 https://github.com/creightonlinza/forever-jukebox.git d063fa5fd32660ca0fce8d90c4d873e81f835c9d
  git -C "$source_dir" checkout -q --detach FETCH_HEAD
  mkdir -p "$(dirname "$engine_dir")"
  mkdir "$engine_dir"
  cp -r "$source_dir/engine/app" "$engine_dir/"
  uv venv --python 3.11 "$engine_dir/.venv"
  uv pip install --python "$engine_dir/.venv/bin/python" -r "$plugin_dir/requirements-engine.txt"
  cd "$engine_dir"
  .venv/bin/python -m app.main --help
)
```

Enable the widget with `omarchy plugin enable yeco.forever-jukebox`.
Open it from the bar, select **Añadir canción**, and pick a local audio file.

## Remove

Run `omarchy plugin remove yeco.forever-jukebox`. Imported audio, graphs and
the engine stay in `${XDG_DATA_HOME:-$HOME/.local/share}/omarchy-forever-jukebox`.

## Credits and licenses

The widget is MIT licensed. It adapts visualization and graph code from
[Forever Jukebox](https://github.com/creightonlinza/forever-jukebox). See
[UPSTREAM-LICENSE](UPSTREAM-LICENSE) for the upstream notice. The separate
[madmom-beats-lite](https://github.com/creightonlinza/madmom-beats-lite)
dependency includes beat-tracking models under their own license terms.
