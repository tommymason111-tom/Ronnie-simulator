"""The automatic reminder (owner, 2 January 2027: "Yes"). .claude/settings.json runs it before each command: if a script here already does that job, Claude gets one line saying which.
It never stops, allows or changes a command, it says nothing if a script's already being used, and the same line comes at most once an hour in a chat. Turn it off: take the hook out of .claude/settings.json.
Try it: echo '{"tool_name":"Bash","tool_input":{"command":"gh run view 1"}}' | python3 tools/quick/hint.py"""
import json, os, re, sys, time
EVERY = 3600
# (what's typed, with anything in quotes taken out first; the script; what it saves doing)
RULES = [
    (r'\bgh run (view|list|watch)\b|\bgh api\b.*\bactions/', 'fails.py <ci-name>', "a whole GitHub run, only the new failures (news.py says which have finished)"),
    (r'\bnode run\.mjs (?!lint|syntax|static)\w', 't.py name:K=V', 'runs tests within their time and prints only the failures (versus.py: is it on the live game too?)'),
    (r'\bgit (?:-C \S+ )?merge (?!--abort|--ff-only|-base)', 'join.py <branch>', 'merges, settles the version stamps, lints and commits (--look first)'),
    (r'tools/release/bump\.py|tools/stamp\.py', 'prep.py <version> "note"', 'everything before a release as one commit (--try puts it back)'),
    (r'pushlive\.sh', 'golive.py <hash> "<owner\'s words>"', "puts it live and looks at the crashes; only with the owner's yes"),
    (r'\bgit (?:-C \S+ )?(diff|log -p|show) [^|;]*origin/claude/', 'diffs.py <branch>', 'what a branch changes, word by word'),
    (r'\bgit (?:-C \S+ )?log [^|;]*origin/claude/', 'news.py', "what every computer's pushed and says, only what's new"),
    (r'\bgit (?:-C \S+ )?push [^|;]*claude/ci-', 'ci.py <name> auto', 'starts the tests a change needs on GitHub'),
    (r'\b(grep|rg|sed -n|awk|cat|head)\b[^|;]*\bjs/', 'look.py "words" [files]', 'prints the piece round each match, not the whole 8,000-character line'),
    (r'\bffmpeg\b', 'film.py in.mp4 out.jpg', 'a film as one sheet of pictures, or made light enough to send'),
    (r'\bmontage\b|\bconvert\b.*[+-]append', 'sheet.py out.jpg a.jpg=words', 'pictures side by side in one, with words'),
]
def pick(tool, i):
    if tool == 'mcp__claude-code-remote__list_events': return 'chat.py', "another computer's chat, only who said what (ask for 40 or more events, so they're saved to a file, then run it on that)"
    if tool == 'Grep': return RULES[8][1:] if i.get('output_mode') == 'content' and re.search(r'(^|/)js(/|$)', i.get('path') or '') else None
    c = i.get('command') or ''
    if tool != 'Bash' or 'tools/quick/' in c: return None
    if re.search(r'workers\.dev/crashes', c): return 'crash.py [version|words]', "players' crash reports for a version, or about a word"
    c = re.sub(r"<<-?\s*['\"]?(\w+)['\"]?.*?\n\1\b", ' ', c, flags=re.S); c = re.sub(r"'[^']*'|\"(?:\\.|[^\"\\])*\"", 'Q', c)
    return next(((s, w) for r, s, w in RULES if re.search(r, c)), None)
def main():
    d = json.load(sys.stdin); h = pick(d.get('tool_name'), d.get('tool_input') or {})
    if not h: return
    f = '/tmp/rsq-hint-' + (re.sub(r'\W', '', str(d.get('session_id') or 'x'))[:40]) + '.json'; now = time.time()
    try: said = json.load(open(f))
    except Exception: said = {}
    if now - said.get(h[0], 0) < EVERY: return
    said[h[0]] = now; json.dump(said, open(f, 'w'))
    print(json.dumps({'hookSpecificOutput': {'hookEventName': 'PreToolUse', 'additionalContext': f'A script does this for less: python3 tools/quick/{h[0]}: {h[1]}. Use it next time unless it can\'t do what you need.'}}))
if __name__ == '__main__':
    try: main()
    except Exception: pass      # (a reminder must never get in the way)
