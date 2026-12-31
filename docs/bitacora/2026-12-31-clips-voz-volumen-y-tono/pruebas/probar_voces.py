"""Las voces de los clips sin el juego: el emparejado de volumen y render_clip.encode con cuadros de prueba.
Uso: python -I probar_voces.py <demo con voz de ClientMod> <tick en que alguien habla> <carpeta de trabajo>"""
import glob, json, math, os, subprocess, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "..", "render"))
import leer_demo, render_clip, voces

tone = lambda amp, n: [int(amp * math.sin(i / 20)) for i in range(n * voces.FRAME_SAMPLES)]
level = lambda x: math.sqrt(sum(v * v for v in x) / len(x)) / 32768
for amp in (600, 5000, 30000):  # de -38 a -4 dBFS: todos al mismo volumen, y las pausas no cuentan
    pcm = tone(amp, 60) + [0] * (100 * voces.FRAME_SAMPLES)
    assert abs(level(tone(amp, 60)) * voces.level_gain(pcm) / voces.LEVEL - 1) < 0.02, amp
assert voces.level_gain([0] * 4800) == 0 and voces.level_gain(tone(3, 60)) == voces.MAX_GAIN

demo, tick, work = sys.argv[1], int(sys.argv[2]), sys.argv[3]
d = leer_demo.Demo(demo).parse()
FF = "ffmpeg"
cfg = {"client": "v34", "ffmpeg": FF, "fps": 60, "width": 320, "height": 180, "crf": 30, "preset": "ultrafast"}
for name, game, voice in (("juego_y_voces", True, d.voice), ("solo_voces", False, d.voice), ("solo_juego", True, None)):
    prefix = os.path.join(work, name + "_")
    subprocess.run([FF, "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=s=320x180:r=60:d=5.5", prefix + "%04d.tga"], check=True)
    if game:
        subprocess.run([FF, "-v", "error", "-y", "-f", "lavfi", "-i", "anoisesrc=r=44100:a=0.05:d=5.7", "-ac", "2", prefix + ".wav"], check=True)
    out = os.path.join(work, name + ".mp4")
    render_clip.encode(cfg, [prefix], [(tick, tick + 500)], d.tick_interval, out, voice=voice)
    info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-of", "json", out], capture_output=True).stdout)["streams"]
    a = next(s for s in info if s["codec_type"] == "audio"); v = next(s for s in info if s["codec_type"] == "video")
    assert (a["sample_rate"], a["channels"], v["nb_frames"]) == ("44100", 2, "300") and abs(float(a["duration"]) - 5) < 0.05, (name, a)
    assert not glob.glob(os.path.join(work, "*.f32")), "quedó el audio temporal"
    r = subprocess.run([FF, "-hide_banner", "-i", out, "-af", "volumedetect", "-vn", "-f", "null", "-"], capture_output=True, text=True).stderr
    print(name, "bien:", r.split("mean_volume: ")[1].split("\n")[0])
