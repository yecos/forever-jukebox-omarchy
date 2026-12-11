import hashlib
import json
import mmap
import os
from pathlib import Path
import random
import select
import shutil
import subprocess
import sys
import tempfile

PLUGIN = Path(__file__).resolve().parent
DATA = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local/share")
LIBRARY = DATA / "omarchy-forever-jukebox" / "tracks"
ENGINE = LIBRARY.parent / "engine"
FRAME_BYTES = 4
RATE = 48000


def library():
    tracks = []
    for entry in LIBRARY.glob("*/info.json"):
        try:
            track = json.loads(entry.read_text())
            if track["id"] == entry.parent.name and (entry.parent / "graph.json").is_file():
                tracks.append(track)
        except (OSError, ValueError, KeyError, TypeError):
            continue
    print(json.dumps(sorted(tracks, key=lambda track: track["title"].casefold())))


def analyze(source):
    source = source.resolve(strict=True)
    if not source.is_file() or source.stat().st_size > 256 * 1024**2:
        raise ValueError("Audio file exceeds the 256 MB limit or is not a regular file")
    with source.open("rb") as stream:
        key = hashlib.file_digest(stream, "sha256").hexdigest()
    target = LIBRARY / key
    if target.exists():
        return
    duration = float(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "a:0",
        "-show_entries", "format=duration", "-of", "csv=p=0", str(source)
    ]))
    if not 2 <= duration <= 1800:
        raise ValueError("Choose a track between 2 seconds and 30 minutes")
    with tempfile.TemporaryDirectory(dir=LIBRARY.parent) as staging:
        stage = Path(staging)
        audio = stage / ("audio" + source.suffix[:15])
        shutil.copyfile(source, audio)
        analysis = stage / "analysis.json"
        subprocess.run([
            str(ENGINE / ".venv/bin/python"), "-m", "app.main", str(audio),
            "-o", str(analysis)
        ], cwd=ENGINE, env={**os.environ, "ENGINE_PROGRESS": "true"}, check=True)
        print("PROGRESS:99:graph", flush=True)
        with (stage / "graph.json").open("w") as graph_file:
            subprocess.run(["node", str(PLUGIN / "graph.cjs"), str(analysis)],
                           stdout=graph_file, check=True)
        analysis.unlink()
        (stage / "info.json").write_text(json.dumps({
            "id": key, "title": source.stem[:180], "audio": audio.name
        }))
        try:
            stage.rename(target)
        except OSError:
            if not (target / "info.json").is_file():
                raise


def track_folder(key):
    if len(key) != 64 or any(char not in "0123456789abcdef" for char in key):
        raise ValueError("Invalid track ID")
    return LIBRARY / key


def play(key):
    folder = track_folder(key)
    audio = folder / json.loads((folder / "info.json").read_text())["audio"]
    graph = json.loads((folder / "graph.json").read_text())
    beats = graph["beats"]
    with tempfile.TemporaryFile() as pcm:
        subprocess.run([
            "ffmpeg", "-nostdin", "-v", "error", "-i", str(audio),
            "-f", "s16le", "-ac", "2", "-ar", str(RATE), "pipe:1"
        ], stdout=pcm, check=True)
        if not pcm.tell():
            raise ValueError("No decoded audio")
        with mmap.mmap(pcm.fileno(), 0, access=mmap.ACCESS_READ) as samples:
            with subprocess.Popen([
                "pw-cat", "--playback", "--raw", "--rate", str(RATE),
                "--channels", "2", "--format", "s16", "--latency", "100ms", "-"
            ], stdin=subprocess.PIPE) as sink:
                stream_beats(samples, sink.stdin, beats, graph["anchor"])


def stream_beats(samples, output, beats, anchor):
    if not beats:
        raise ValueError("No beats were found in this track")

    total_frames = len(samples) // FRAME_BYTES
    while beats and round(beats[-1][0] * RATE) >= total_frames:
        beats = beats[:-1]
    if not beats:
        raise ValueError("No beats fall inside the decoded audio")
    starts = [round(beat[0] * RATE) for beat in beats]
    ends = starts[1:] + [min(total_frames, round((beats[-1][0] + beats[-1][1]) * RATE))]
    if not all(0 <= start < end <= total_frames for start, end in zip(starts, ends)):
        raise ValueError("Invalid beat boundaries")

    commands_fd = sys.stdin.fileno()
    pending = b""
    index = 0
    origin = -1
    paused = False
    jump_requested = False
    chance = 0.18
    print("PLAYING", flush=True)
    while True:
        first = starts[index]
        last = ends[index]
        for frame in range(first, last, RATE // 50):
            while select.select([commands_fd], [], [], None if paused else 0)[0]:
                chunk = os.read(commands_fd, 4096)
                if not chunk:
                    return
                commands = (pending + chunk).split(b"\n")
                pending = commands.pop()
                if len(pending) > 4096:
                    raise ValueError("Playback command is too long")
                for command in commands:
                    command = command.strip()
                    if command == b"stop":
                        return
                    if command == b"pause":
                        paused = True
                    elif command == b"resume":
                        paused = False
                    elif command == b"jump":
                        jump_requested = True
            if frame == first:
                print(f"BEAT:{index}:{origin}", flush=True)
            end = min(last, frame + RATE // 50)
            output.write(samples[frame * FRAME_BYTES:end * FRAME_BYTES])
        # An edge leaves the beat we're about to enter. Its start and the
        # destination's start are the two points matched by the analysis.
        seed = (index + 1) % len(beats)
        _, duration, neighbors = beats[seed]
        neighbors = [destination for destination in neighbors if 1 <= destination <= len(beats)]
        origin = -1
        index = seed
        if neighbors:
            if seed + 1 == anchor:
                index = neighbors[0] - 1
            elif jump_requested:
                index = random.choice(neighbors) - 1
            else:
                chance = min(0.5, chance + 0.02 * duration / 0.5)
                if random.random() < chance:
                    index = random.choice(neighbors) - 1
                    chance = 0.18
            if index != seed:
                origin = seed
                jump_requested = False


if __name__ == "__main__":
    LIBRARY.mkdir(parents=True, exist_ok=True)
    action = sys.argv[1]
    try:
        if action == "list":
            library()
        elif action == "graph":
            print((track_folder(sys.argv[2]) / "graph.json").read_text())
        elif action == "import":
            analyze(Path(sys.argv[2]))
        elif action == "play":
            play(sys.argv[2])
        else:
            raise ValueError("Unknown command")
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        print(error, file=sys.stderr)
        sys.exit(1)
