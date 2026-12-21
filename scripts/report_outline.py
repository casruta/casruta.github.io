"""Use the same outline for source drafts and published editions."""
import re

from check_structure import SECTIONS, validate

FRENCH = ("Introduction", "Faits saillants", "Données", "Résultats", "Conclusion")


NEWS = {
    "en": ("Introduction", "Key Findings", "Results", "Conclusion"),
    "fr": ("Introduction", "Faits saillants", "Résultats", "Conclusion"),
}


def check_news(text, lang):
    """Check public structure without declaring editorial or factual approval."""
    headings = list(re.finditer(r"^(#{1,6}) +([^\n]+)$", text, re.M))
    if not headings or headings[0][1] != "#" or text[:headings[0].start()].strip():
        raise ValueError("Start with one subject-first headline")
    subject, sep, finding = headings[0][2].partition(":")
    if not sep or not subject.strip() or not finding.strip() or finding.rstrip().endswith("?"):
        raise ValueError("State the subject and a finding in the headline")
    expected = NEWS[lang]
    if tuple(h[2] for h in headings if h[1] == "##") != expected:
        raise ValueError("Expected these news sections in order: " + ", ".join(expected))
    current = None
    seen = set()
    topics = 0
    for i, h in enumerate(headings[1:], 1):
        level, label = h[1], h[2].strip()
        if label.casefold() in seen:
            raise ValueError("Duplicate article heading: " + label)
        seen.add(label.casefold())
        body = text[h.end():headings[i + 1].start() if i + 1 < len(headings) else None].strip()
        if level == "##":
            current = label
        elif level == "###" and current == expected[2]:
            topics += 1
        else:
            raise ValueError("Only Results may contain case subheadings")
        if not body and label != expected[2]:
            raise ValueError("Empty article section: " + label)
    if not topics:
        raise ValueError("Give Results at least one case subheading")


def check(text, lang, publication_format=None):
    if publication_format == "news-analysis":
        return check_news(text, lang)
    if publication_format is not None:
        raise ValueError("Unknown publication format: " + publication_format)
    if lang == "fr":
        headings = re.findall(r"^## (.*)$", text, re.M)
        if headings != list(FRENCH):
            raise ValueError("Expected these French sections in order: " + ", ".join(FRENCH))
        labels = dict(zip(FRENCH, SECTIONS))
        text = re.sub(r"^## (.*)$", lambda m: "## " + labels[m[1]], text, flags=re.M)
    validate(text)
