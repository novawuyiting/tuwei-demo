"""Usage: python3 scripts/build-cefrj.py /path/to/cefrj-vocabulary-profile-1.5.csv"""
from pathlib import Path
import collections, csv, json, sys, subprocess

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]).resolve()
if subprocess.check_output(['git','hash-object',str(source)],text=True).strip() != 'e89799a7f91a8ae5540e722874edf9158ef8685b':
    raise ValueError("Expected CEFR-J v1.5 CSV from openlanguageprofiles/olp-en-cefrj (original line endings)")
pos = ['noun','verb','adjective','adverb','pronoun','preposition','conjunction','determiner',
       'be-verb','modal auxiliary','interjection','do-verb','number','have-verb','infinitive-to']
levels = ['A1','A2','B1','B2']
rows = collections.defaultdict(list)
with source.open(encoding='utf8', newline='') as f:
    for row in csv.DictReader(f):
        rows[row['headword']].append([levels.index(row['CEFR']),pos.index(row['pos'])])
assert len(rows)==6867 and sum(map(len,rows.values()))==7799
# Keep the exact headword (including variants), all POS and all original levels.
data = [[head, *[level*len(pos)+p for level,p in sorted(tags)]] for head,tags in rows.items()]
js = '// The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies.\n'
js += '// © Tono Laboratory, TUFS. Via https://github.com/openlanguageprofiles/olp-en-cefrj (see README).\n'
js += 'window.CEFRJ=[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in data)+'\n];\n'
(root/'cefrj.js').write_text(js,encoding='utf8')
