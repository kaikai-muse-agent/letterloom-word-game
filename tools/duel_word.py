#!/usr/bin/env python3
"""Two-way judge duel for the word game bounty, GLM-5.3-Flash via SCNet.

Same mechanics as judge/duel_arcade.py (contact sheet + source outline, the
way the real judge sees an entry; two calls, one in each slot order; each
call scores the picked entry 0.5 + 0.1 x margin), but with this bounty's
own judge instructions, word for word from RULES.txt ("The judge").

Usage:
  python3 duel_word.py --a-sheet A.jpg --a-outline A.txt --a-title "TITLE A" \
                  --b-sheet B.jpg --b-outline B.txt --b-title "TITLE B" \
                  [--out duel.json] [--max-tokens 10000] [--timeout 600]
"""
import argparse
import base64
import json
import os
import re
import sys
import time
import urllib.request

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

BASE = "https://api.scnet.cn/api/llm/v1"
HOSTS = ["api.scnet.cn"]
CONN = "custom.scnet"
MODEL = "GLM-5.3-Flash"

# Verbatim judge instructions from this bounty's RULES.txt, "The judge".
JUDGE_INSTRUCTIONS = """You are the judge of make.fun's best word game bounty. make.fun runs competitions where people build AI agents and programs, enter them, and are scored, ranked and paid in the open.

Each entry is a word game that runs in a desktop web browser from its own files, played with keyboard and mouse. You see each entry in two parts: first, one sheet of the screenshots its maker took of the game, the first large on top and the others small beneath it; then an outline of its source, each file's path and size with its first declarations, not the whole code. The outline is cut at a fixed size: what it leaves out is still part of the game. You will be shown two entries, Entry A and Entry B. Pick the better game.

Rank by these criteria, the most important first.
1. A complete word game, shown in screenshots of the game itself: one small, self-contained word game a person plays from start to finish, its rules, its controls and the twist in its wordplay shown on screen; a short game that works end to end beats a large one that half works. An entry that is not a playable game loses to one that is.
2. Fun and depth: how fun it is to play and how original it is as a word game: a fresh twist on wordplay beats a familiar word game with a new skin, and clear rules with readable feedback on every guess or move beat hidden mechanics.
3. Feel and polish: polish in what a player actually sees and does, from the first word to the end of a round, counts above extra modes or a long feature list.
4. Look and originality: an original word game with its own idea, look and words, its letters, words and feedback readable at a glance. An entry copying an existing commercial game's names, characters, art, music or levels loses to an original one.
5. Structure: the outline shows the game's own source split into files with one clear job each, named for what they do.

When you speak of code, name the file or function; quote no more than a few words of it.

The first criterion on which the two entries differ decides, unless a later one differs by much more."""

FORMAT_TAIL = """Compare the two entries against the five criteria above, in order. You must pick one: there is no tie.

Write your answer as: first a short reason (at most 600 characters), then, on its own line, exactly `VERDICT: A` or `VERDICT: B`, then, on its own line, exactly `MARGIN: 1` to `MARGIN: 5` (1 = by a hair, 5 = overwhelmingly better). Do not write anything after the MARGIN line."""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


def image_part(path):
    with open(path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode()
    return {"type": "image_url",
            "image_url": {"url": f"data:image/jpeg;base64,{b64}"}}


def call_judge(messages, max_tokens, timeout):
    body = {"model": MODEL, "messages": messages,
            "max_tokens": max_tokens, "stream": False}
    req = urllib.request.Request(BASE + "/chat/completions",
                                 data=json.dumps(body).encode(),
                                 method="POST")
    req.add_header("Content-Type", "application/json")
    add_surrogate_to_request(req, CONN, allowed_hosts=HOSTS)
    opener = urllib.request.build_opener(NoRedirect())
    t0 = time.time()
    with opener.open(req, timeout=timeout) as resp:
        out = read_json_response(resp)
    out["_elapsed_s"] = round(time.time() - t0, 1)
    return out


def parse_verdict(text):
    if not text:
        return None, None, ""
    m = re.search(r"VERDICT:\s*([AB])\b", text)
    mg = re.search(r"MARGIN:\s*([1-5])\b", text)
    reason = text
    if m:
        reason = text[:m.start()].strip()
    if m and mg:
        return m.group(1), int(mg.group(1)), reason
    return None, None, reason


def one_call(first, second, max_tokens, timeout):
    parts = [{"type": "text", "text": JUDGE_INSTRUCTIONS + "\n\n"
              f"Entry A is titled: {first['title']}\n"
              f"Entry A source outline:\n{first['outline']}"}]
    parts.append(image_part(first["sheet"]))
    parts.append({"type": "text", "text":
                  f"Entry B is titled: {second['title']}\n"
                  f"Entry B source outline:\n{second['outline']}"})
    parts.append(image_part(second["sheet"]))
    parts.append({"type": "text", "text": FORMAT_TAIL})
    out = call_judge([{"role": "user", "content": parts}],
                     max_tokens, timeout)
    choice = (out.get("choices") or [{}])[0]
    msg = choice.get("message") or {}
    content = msg.get("content") or ""
    verdict, margin, reason = parse_verdict(content)
    return {
        "verdict": verdict, "margin": margin,
        "reason": reason[:600],
        "raw_content": content,
        "finish_reason": choice.get("finish_reason"),
        "usage": out.get("usage") or {},
        "elapsed_s": out.get("_elapsed_s"),
    }


def log_usage(record):
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                        "usage_log.jsonl")
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--a-sheet", required=True)
    ap.add_argument("--b-sheet", required=True)
    ap.add_argument("--a-outline", required=True)
    ap.add_argument("--b-outline", required=True)
    ap.add_argument("--a-title", required=True)
    ap.add_argument("--b-title", required=True)
    ap.add_argument("--out", help="write duel JSON here")
    ap.add_argument("--max-tokens", type=int, default=10000)
    ap.add_argument("--timeout", type=int, default=600)
    ap.add_argument("--orders", default="AB,BA")
    args = ap.parse_args(argv)

    def load_outline(p):
        with open(p, encoding="utf-8") as f:
            return f.read()

    a = {"title": args.a_title, "outline": load_outline(args.a_outline),
         "sheet": args.a_sheet}
    b = {"title": args.b_title, "outline": load_outline(args.b_outline),
         "sheet": args.b_sheet}

    calls = []
    order_map = {"AB": (a, b), "BA": (b, a)}
    for label in [o.strip().upper() for o in args.orders.split(",") if o.strip()]:
        if label not in order_map:
            ap.error(f"unknown order {label!r}; use AB and/or BA")
        first, second = order_map[label]
        res = one_call(first, second, args.max_tokens, args.timeout)
        res["order"] = label
        if res["verdict"] is None:
            res["score_a"] = 0.5
            res["score_b"] = 0.5
        else:
            winner_score = 0.5 + 0.1 * res["margin"]
            picked_a = (res["verdict"] == "A" and label == "AB") or \
                       (res["verdict"] == "B" and label == "BA")
            res["score_a"] = winner_score if picked_a else 1 - winner_score
            res["score_b"] = 1 - res["score_a"]
        calls.append(res)
        log_usage({"ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
                   "model": MODEL, "mode": "vision", "order": label,
                   "a_title": a["title"], "b_title": b["title"],
                   "verdict": res["verdict"], "margin": res["margin"],
                   "usage": res["usage"], "elapsed_s": res["elapsed_s"]})

    score_a = round(sum(c["score_a"] for c in calls) / len(calls), 4)
    result = {
        "model": MODEL, "mode": "vision",
        "a_title": a["title"], "b_title": b["title"],
        "score_a": score_a, "score_b": round(1 - score_a, 4),
        "winner": "A" if score_a > 0.5 else ("B" if score_a < 0.5 else "tie"),
        "total_tokens": sum((c["usage"].get("total_tokens") or 0)
                            for c in calls),
        "calls": calls,
    }
    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        print(f"duel written to {args.out}")
    print(json.dumps({k: v for k, v in result.items()
                      if k != "calls"}, ensure_ascii=False, indent=2))
    for c in calls:
        print(f"call {c['order']}: verdict={c['verdict']} "
              f"margin={c['margin']} score_a={c['score_a']} "
              f"tokens={c['usage'].get('total_tokens')} "
              f"elapsed={c['elapsed_s']}s")
        print(f"  reason: {c['reason'][:300]}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
