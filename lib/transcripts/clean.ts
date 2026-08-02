export interface TranscriptSegment {
  text: string;
  startSeconds: number;
  endSeconds: number;
}

export interface TranscriptCue {
  text: string;
  start: number;
  duration: number;
}

/** Strips non-speech annotations ("[Music]", "[Applause]") and normalizes whitespace. */
export function cleanTranscriptText(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n+/g, " ")
    .trim();
}

/**
 * Groups raw caption cues into logical segments up to `maxCharsPerSegment`,
 * preserving start/end timestamps so knowledge units can cite an exact
 * source_timestamp_start / source_timestamp_end.
 */
export function segmentTranscript(cues: TranscriptCue[], maxCharsPerSegment = 800): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  let buffer = "";
  let segStart: number | null = null;
  let segEnd = 0;

  for (const cue of cues) {
    const text = cleanTranscriptText(cue.text);
    if (!text) continue;

    if (segStart === null) segStart = cue.start;
    buffer = buffer ? `${buffer} ${text}` : text;
    segEnd = cue.start + cue.duration;

    if (buffer.length >= maxCharsPerSegment) {
      segments.push({ text: buffer, startSeconds: segStart, endSeconds: segEnd });
      buffer = "";
      segStart = null;
    }
  }

  if (buffer && segStart !== null) {
    segments.push({ text: buffer, startSeconds: segStart, endSeconds: segEnd });
  }

  return segments;
}

/** Parses a basic SRT file into cues, for use with captions.download's tfmt=srt output. */
export function parseSrt(srt: string): TranscriptCue[] {
  const blocks = srt.replace(/\r\n/g, "\n").split(/\n\n+/);
  const cues: TranscriptCue[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").filter(Boolean);
    const timeLine = lines.find((line) => line.includes("-->"));
    if (!timeLine) continue;

    const [startRaw, endRaw] = timeLine.split("-->").map((s) => s.trim());
    const start = srtTimeToSeconds(startRaw);
    const end = srtTimeToSeconds(endRaw);
    const textLines = lines.slice(lines.indexOf(timeLine) + 1);
    const text = textLines.join(" ").trim();
    if (!text) continue;

    cues.push({ text, start, duration: Math.max(0, end - start) });
  }

  return cues;
}

function srtTimeToSeconds(time: string): number {
  const match = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(time);
  if (!match) return 0;
  const [, h, m, s, ms] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000;
}
