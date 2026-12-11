"""Builds the online audience. Every fact on a persona says where it came from."""
import random
import re
from dataclasses import asdict, dataclass, field

from . import data, graph

# How a fact got onto a persona.
PUBLISHED = "published figure"      # drawn in proportion to a published figure
ASSUMED = "assumed"                 # our choice; no data behind it
NEMOTRON = "synthetic dataset"      # copied from a Nemotron synthetic persona
COMMUNITY = "community note"        # contributed and attributed
SCRIPTED = "scripted role"          # an account type we wrote, not from data
BY_USER = "set by you"              # a setting chosen for this run

AGE_MIN, AGE_MAX = 18, 49

HABITS = [  # (key, share of personas, chance of being online in a round, wording)
    ("quiet", 0.6, 0.45, "mostly reads and rarely reacts"),
    ("regular", 0.3, 0.7, "reacts now and then"),
    ("loud", 0.1, 0.95, "posts and replies a lot"),
]

# Mild leanings, two per person. A single blunt label ("doubts what brands claim") was acted
# out almost every time and decided the result, whatever the ad was.
OUTLOOKS = [
    "often skims past ads",
    "enjoys a good joke",
    "sometimes questions big claims",
    "has a soft spot for familiar brands",
    "keeps half an eye on price",
    "pays attention to how families are shown",
]

ROLES = [
    ("meme_page", "A meme page. Turns anything with a hook into a joke or remix."),
    ("reporter", "A trade and culture reporter. Picks up posts only when there is a story."),
    ("nitpicker", "Checks claims and small print and points out what does not add up."),
    ("brand_fan", "A loyal customer of the brand who tends to defend it."),
    ("rival_fan", "Prefers a competing brand and says so."),
    ("outrage", "An account that looks for something to be offended by and amplifies it."),
]

_SENSITIVE = re.compile(
    r"\b(caste|religio\w*|temple|mosque|church|gurdwara|mandir|masjid|puja|pooja|namaz|"
    r"prayer\w*|worship\w*|hindu\w*|muslim\w*|christian\w*|sikh\w*|jain\w*|buddhis\w*|"
    r"bhajan\w*|devotion\w*|pilgrim\w*)\b", re.I)


@dataclass
class Fact:
    key: str
    label: str
    value: str
    status: str
    source: str = ""
    year: str = ""
    url: str = ""
    note: str = ""


@dataclass
class Member:
    agent_id: int
    handle: str
    kind: str                       # "persona", "role" or "brand"
    state: str = ""
    activity: float = 1.0
    facts: list = field(default_factory=list)

    def get(self, key):
        return next((f.value for f in self.facts if f.key == key), None)

    def as_dict(self):
        return asdict(self)


def apportion(total, weights):
    """Split a whole number in proportion to weights (largest remainder)."""
    scale = sum(weights.values())
    if total <= 0 or scale <= 0:
        return {k: 0 for k in weights}
    exact = {k: total * w / scale for k, w in weights.items()}
    counts = {k: int(v) for k, v in exact.items()}
    spare = total - sum(counts.values())
    for k in sorted(exact, key=lambda k: exact[k] - counts[k], reverse=True)[:spare]:
        counts[k] += 1
    return counts


def _flags(count, percent, rng):
    """A shuffled list of True/False with the published share of True."""
    yes = round(count * percent / 100)
    flags = [True] * yes + [False] * (count - yes)
    rng.shuffle(flags)
    return flags


def online_cells(facts, state):
    """Weight of each (gender, area) group among people who have used the internet."""
    urban = float(data.fact(facts, state, "urban_population_share", "urban")["value"])
    cells = {}
    for gender, measure in (("woman", "women_ever_used_internet"), ("man", "men_ever_used_internet")):
        for area, share in (("urban", urban), ("rural", 100 - urban)):
            used = float(data.fact(facts, state, measure, area)["value"])
            cells[(gender, area)] = share / 100 * 0.5 * used / 100
    return cells


def online_population(facts, state):
    """Roughly how many people in a state have used the internet, in thousands.

    The 2026 population projection times the share online. That share comes from NFHS-6,
    which asks ages 15-49, so treat this as a weight between states and not as a headcount.
    """
    people = float(data.fact(facts, state, "projected_population", "total")["value"])
    return people * sum(online_cells(facts, state).values())


def _published(key, label, value, row, source, note=""):
    return Fact(key, label, value, PUBLISHED, source, row["period"], row["source_url"], note)


def role_sets(crowd):
    """One set of scripted accounts for about every 2,000 people, at most 20."""
    return min(20, max(1, round(crowd / 2000)))


def role_type(handle):
    return re.sub(r"_\d+$", "", handle)


def distinct_profiles(members):
    """How many different fact sheets there are among the people."""
    return len({tuple((f.key, f.value) for f in m.facts) for m in members if m.kind == "persona"})


def _state_personas(state, count, facts, rng, notes, nemotron, attitudes=True):
    cells = online_cells(facts, state)
    counts = apportion(count, cells)
    urban_row = data.fact(facts, state, "urban_population_share", "urban")
    habit_counts = apportion(count, {h[0]: h[1] for h in HABITS})
    habits = [k for k, n in habit_counts.items() for _ in range(n)]
    rng.shuffle(habits)
    shuffled = list(nemotron)
    rng.shuffle(shuffled)
    pool = {}                       # (sex, zone) -> dataset rows not yet used
    for row in shuffled:
        try:
            if AGE_MIN <= int(row.get("age")) <= AGE_MAX:
                key = (str(row.get("sex", "")).lower(), str(row.get("zone", "")).lower())
                pool.setdefault(key, []).append(row)
        except (TypeError, ValueError):
            continue
    people = []

    for (gender, area), n in counts.items():
        if not n:
            continue
        measure = "women_ever_used_internet" if gender == "woman" else "men_ever_used_internet"
        internet = data.fact(facts, state, measure, area)
        if gender == "woman":
            school_row = data.fact(facts, state, "women_10plus_years_schooling", area)
            phone_row = data.fact(facts, state, "women_with_mobile_they_use", area)
            schooled = _flags(n, float(school_row["value"]), rng)
            phone = _flags(n, float(phone_row["value"]), rng)
        spend = data.fact(facts, state, "monthly_per_capita_consumption_without_imputation", area)

        for i in range(n):
            rows = pool.get(("female" if gender == "woman" else "male", area))
            match = rows.pop() if rows else None

            where = "town or city" if area == "urban" else "village"
            fs = [
                _published("gender", "Gender", gender, internet, "NFHS-6",
                           "Mix set by internet use; a 50:50 population split is assumed."),
                _published("area", "Lives in", where, urban_row, "Census urban share",
                           "Weighted by NFHS-6 internet use. The 2011 urban share is likely higher today."),
                _published("internet", "Internet", "has used the internet", internet, "NFHS-6",
                           f"{internet['value']}% of this group in {state}. NFHS covers ages 15-49."),
            ]

            def dataset_fact(key, label, value):
                return Fact(key, label, value, NEMOTRON, "NVIDIA Nemotron-Personas-India (CC BY 4.0)",
                            "Census 2011 base", "https://huggingface.co/datasets/nvidia/Nemotron-Personas-India",
                            "A synthetic person, not a real one.")

            if match:
                fs.append(dataset_fact("age", "Age", str(int(match["age"]))))
                for key, label, column in (("occupation", "Work", "occupation"),
                                           ("education", "Education", "education_level"),
                                           ("district", "District", "district"),
                                           ("marital", "Marital status", "marital_status")):
                    value = str(match.get(column) or "").strip()
                    if value and not _SENSITIVE.search(value):
                        fs.append(dataset_fact(key, label, value))
                likes = [h for h in match.get("hobbies_and_interests_list", [])
                         if not _SENSITIVE.search(h)][:3]
                if likes:
                    fs.append(dataset_fact("interests", "Interests", "; ".join(likes)))
            else:
                fs.append(Fact("age", "Age", str(rng.randint(AGE_MIN, AGE_MAX)), ASSUMED,
                               note="Spread evenly from 18 to 49."))
                if gender == "woman":
                    fs.append(_published(
                        "education", "Schooling",
                        "10 or more years of school" if schooled[i] else "fewer than 10 years of school",
                        school_row, "NFHS-6", f"{school_row['value']}% of women in this area have 10+ years. "
                        "Applied to online women, which probably understates their schooling."))
            if gender == "woman":
                fs.append(_published(
                    "phone", "Phone", "has a mobile phone she uses herself" if phone[i] else
                    "does not have a mobile phone of her own", phone_row, "NFHS-6",
                    f"{phone_row['value']}% of women in this area have one. Drawn separately from internet use."))
            fs.append(_published(
                "spend", "Area average spending", f"Rs {int(float(spend['value'])):,} per person per month",
                spend, "HCES fact sheet", "An average for the area, not this person's income."))
            fs.append(Fact("language", "Main language", data.LANGUAGE[state], ASSUMED,
                           note="State's main language. Many people differ."))
            habit = habits[len(people)]
            _, _, activity, wording = next(h for h in HABITS if h[0] == habit)
            fs.append(Fact("habit", "Online habit", wording, ASSUMED))
            leanings = rng.sample(OUTLOOKS, 2)          # drawn even when unused, so the crowd matches
            if attitudes:
                fs.append(Fact("outlook", "Mild leanings about ads", "; ".join(leanings), ASSUMED))
            for j, note in enumerate(notes):
                fs.append(Fact(f"note{j + 1}", f"Local note ({note.get('topic') or 'general'})", note["note"],
                               COMMUNITY, note["source_or_contributor"], note.get("date_added", ""),
                               note=f"Confidence: {note['confidence']}"))
            people.append(Member(0, "", "persona", state, activity, fs))

    rng.shuffle(people)
    return people


# The links each scripted role is closest to.
TENSIONS = {"rival_fan": ("challenges", "exploits"), "nitpicker": ("undercuts", "challenges"),
            "outrage": ("exploits", "undercuts")}


def _role_text(key, text, brief):
    """Scripted accounts pick up names and claims the user confirmed from the brief."""
    if not brief:
        return text
    extra = {"rival_fan": ("competitors", "Rival brands named in the brief"),
             "nitpicker": ("claims", "Claims in the brief to check"),
             "outrage": ("risks", "Possible sore points from the brief")}.get(key)
    if not extra or not brief.get(extra[0]):
        return text
    text = f"{text} {extra[1]}: {'; '.join(brief[extra[0]])}."
    tensions = graph.sentences(brief, TENSIONS[key], 3)
    return f"{text} Tensions in the brief: {' '.join(tensions)}" if tensions else text


def build(states, per_state=33, seed=7, brand_name="Brand", roles=True,
          facts=None, notes=None, nemotron=None, brief=None,
          attitudes=True, audience="", audience_share=0):
    """Return all accounts. agent_id 0 is the brand; ids are consecutive (OASIS needs this).

    per_state is one number for every state, or a {state: number} mapping.
    """
    unknown = [s for s in states if s not in data.STATES]
    if unknown or not states:
        raise ValueError(f"Pick states from {data.STATES}")
    counts = per_state if isinstance(per_state, dict) else {s: per_state for s in states}
    if any(counts.get(s, 0) < 1 for s in states):
        raise ValueError("Every chosen state needs at least one person")
    digits = max(3, len(str(max(counts.values()))))
    facts = facts if facts is not None else data.state_facts()
    if notes is None:
        notes, _ = data.community_notes()

    members = [Member(0, "brand", "brand", facts=[
        Fact("role", "Account", f"The brand: {brand_name}", SCRIPTED)])]
    for state in states:
        rng = random.Random(f"{seed}:{state}")
        local = [n for n in notes if n["state"] == state]
        if len(local) > 5:
            local = rng.sample(local, 5)
        rows = nemotron.get(state, []) if nemotron is not None else data.nemotron_rows(state)
        people = _state_personas(state, counts[state], facts, rng, local, rows, attitudes)
        if audience and audience_share:
            # A separate generator, so turning this on does not change who the people are.
            picker = random.Random(f"{seed}:{state}:audience")
            for person in picker.sample(people, round(len(people) * audience_share / 100)):
                person.facts.append(Fact("audience", "Who the ad is aimed at", f"this person is one of: {audience}",
                                         BY_USER, note="You chose what share of the crowd this applies to."))
        for i, person in enumerate(people, 1):
            person.agent_id = len(members)
            person.handle = f"{data.CODES[state]}_user_{i:0{digits}d}"
            members.append(person)
    if roles:
        for n in range(1, role_sets(sum(counts[s] for s in states)) + 1):
            for key, text in ROLES:
                handle = key if n == 1 else f"{key}_{n}"
                members.append(Member(len(members), handle, "role", facts=[
                    Fact("role", "Account", _role_text(key, text, brief), SCRIPTED,
                         note="Written by us to stir the feed. Not from data.")]))
    return members
