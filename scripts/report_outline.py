"""Use the same outline for source drafts and published editions."""
import re

from check_structure import SECTIONS, validate

FRENCH = ("Introduction", "Faits saillants", "Données", "Résultats", "Conclusion")


def check(text, lang):
    if lang == "fr":
        headings = re.findall(r"^## (.*)$", text, re.M)
        if headings != list(FRENCH):
            raise ValueError("Expected these French sections in order: " + ", ".join(FRENCH))
        labels = dict(zip(FRENCH, SECTIONS))
        text = re.sub(r"^## (.*)$", lambda m: "## " + labels[m[1]], text, flags=re.M)
    validate(text)
