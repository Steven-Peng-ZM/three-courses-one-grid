"""Encode the rendered PNG frame sequence into H.264 MP4 and mux audio (V7 master settings)."""
import argparse
import subprocess
from pathlib import Path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--frames', type=Path, required=True, help='Directory containing frame_00000.png ...')
    ap.add_argument('--num-frames', type=int, default=4797)
    ap.add_argument('--start-number', type=int, default=0)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--audio', type=Path, default=None, help='Optional WAV master track to mux')
    ap.add_argument('--out', type=Path, default=Path('output.mp4'))
    args = ap.parse_args()

    cmd = [
        'ffmpeg', '-y', '-hide_banner',
        '-thread_queue_size', '128',
        '-framerate', str(args.fps), '-start_number', str(args.start_number),
        '-i', str(args.frames / 'frame_%05d.png'),
        '-frames:v', str(args.num_frames),
        '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '15',
        '-profile:v', 'high', '-level:v', '4.2', '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
        '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709',
        '-r', str(args.fps), '-g', '60',
    ]
    if args.audio is not None:
        cmd += ['-i', str(args.audio), '-map', '0:v:0', '-map', '1:a:0',
                '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2']
    else:
        cmd += ['-an']
    cmd += ['-movflags', '+faststart', str(args.out)]
    subprocess.run(cmd, check=True)


if __name__ == '__main__':
    main()
