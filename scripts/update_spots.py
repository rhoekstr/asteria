"""Fill in the pictures of web/data/spots.json, the places on other worlds. Standard library only. Run by hand after adding a place.

Give a place a picture with only its number in NASA's image library and words for people who cannot see it: {"id": "PIA00300", "alt": "..."}.
Add a "title", a "credit", or "live" with words for when it was taken, only where the library's own are missing or wrong. This asks for the rest, one question at a time, and leaves out any picture
that is too small or whose credit names somebody other than NASA and its teams.
"""
import json

import groups
from update_gallery import ask, entry, free

FILE = groups.WEB / "spots.json"


def fill(picture, world):
    """The whole entry, or None if the picture may not be used."""
    for item in ask(nasa_id=picture["id"])[0]:
        got = entry(item, world, picture["alt"])
        if got:
            got["credit"] = got["credit"] or "NASA"  # nobody else is named
            got.update(picture)
        if got and free(got["credit"]):
            return got
        print("Left out", picture["id"], got and got["credit"])
    return None


def main():
    places = json.loads(FILE.read_text())
    for p in places:
        if "picture" in p and "file" not in p["picture"]:
            got = fill(p.pop("picture"), p["world"])
            if got:
                p["picture"] = got
    FILE.write_text("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in places) + "\n]\n")
    print(len(places), "places,", sum("picture" in p for p in places), "with a picture")


if __name__ == "__main__":
    main()
