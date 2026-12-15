"""Read only the public bridge dimensions used by the game. Flag inventory changes."""
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

inventory = json.loads(Path(__file__).with_name("sources.json").read_text())["bridgeInventory"]
for name in ("txdot", "ntad"):
    layer = inventory[name]
    key, *fields = layer["fields"]
    ids = ",".join(f"'{i}'" for i in layer["records"])
    query = urlencode(dict(where=f"{key} IN ({ids})", outFields=",".join(layer["fields"]),
                           returnGeometry="false", f="json"))
    with urlopen(layer["url"] + "?" + query, timeout=45) as response:
        features = json.load(response)["features"]
    rows = [item["attributes"] for item in features]
    current = {row[key]: [round(row[k], 2) for k in fields] for row in rows}
    if len(rows) != len(layer["records"]) or current != layer["records"]:
        raise SystemExit(f"{name} changed since {inventory['retrieved']}. Review the source before updating.")
    print(name, len(current), "bridge records match")
