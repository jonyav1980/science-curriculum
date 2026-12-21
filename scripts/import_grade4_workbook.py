import json
import posixpath
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parent.parent
SOURCE_DIR = ROOT / "specs" / "input"
OUTPUT = ROOT / "data" / "grade4-spec.js"
EDITORIAL_OVERRIDES = {
    "UNIT.09": "מה עושים ביחידת {topic}?",
    "UNIT.21": "תתי־הנושאים",
    "UNIT.22": "ברוכים הבאים ליחידת {topic}!",
    "UNIT.23": "תתי־הנושאים ביחידת {topic}",
    "STEP.04": "שלב {step} מתוך 2",
    "HOME.19": "איך מתקדמים?",
    "HOME.20": "המטרה שלכם: לסיים את כל יחידות הלימוד!",
    "HOME.21": "בכל יחידה יש כמה תתי־יחידות (שיעורים).",
    "HOME.22": "בד׳: חובה ללחוץ ״סיימתי את השיעור״. בו׳: משלימים חידון ומאשרים סיום יחידה.",
    "HOME.23": "שיעורי העשרה בכיתה ד׳ הם לבחירה.",
    "HOME.25": "בחרו כיתה ונתחיל לחקור!",
    "FIND.02": "כתבו נושא או שיעור לחיפוש",
    "TERM.11": "כאן יופיעו המושגים של היחידות שתסיימו.",
    "TERM.12": "סיימו יחידה כדי לראות כאן את המושגים שלה.",
    "TERM.15": "מושגים שלמדנו",
}
MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
DOC_REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PACKAGE_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships"


def fail(message):
    raise ValueError(message)


def column_index(cell_ref):
    letters = re.match(r"[A-Z]+", cell_ref).group(0)
    index = 0
    for letter in letters:
        index = index * 26 + ord(letter) - ord("A") + 1
    return index - 1


def read_workbook(path):
    with zipfile.ZipFile(path) as archive:
        workbook = ElementTree.fromstring(archive.read("xl/workbook.xml"))
        relationships = ElementTree.fromstring(
            archive.read("xl/_rels/workbook.xml.rels")
        )
        targets = {
            relationship.attrib["Id"]: relationship.attrib["Target"]
            for relationship in relationships.findall(
                f"{{{PACKAGE_REL_NS}}}Relationship"
            )
        }
        shared_strings = []
        if "xl/sharedStrings.xml" in archive.namelist():
            strings = ElementTree.fromstring(archive.read("xl/sharedStrings.xml"))
            shared_strings = [
                "".join(text.text or "" for text in item.findall(f".//{{{MAIN_NS}}}t"))
                for item in strings.findall(f"{{{MAIN_NS}}}si")
            ]

        sheets = {}
        for sheet in workbook.findall(f".//{{{MAIN_NS}}}sheet"):
            target = targets[sheet.attrib[f"{{{DOC_REL_NS}}}id"]]
            if target.startswith("/"):
                sheet_path = target.lstrip("/")
            elif target.startswith("xl/"):
                sheet_path = target
            else:
                sheet_path = posixpath.normpath(posixpath.join("xl", target))
            root = ElementTree.fromstring(archive.read(sheet_path))
            rows = {}
            for row in root.findall(f".//{{{MAIN_NS}}}sheetData/{{{MAIN_NS}}}row"):
                values = {}
                for cell in row.findall(f"{{{MAIN_NS}}}c"):
                    value = cell.find(f"{{{MAIN_NS}}}v")
                    text = "" if value is None else value.text or ""
                    if cell.attrib.get("t") == "s" and text:
                        text = shared_strings[int(text)]
                    elif cell.attrib.get("t") == "inlineStr":
                        text = "".join(
                            item.text or "" for item in cell.findall(f".//{{{MAIN_NS}}}t")
                        )
                    values[column_index(cell.attrib["r"])] = text
                rows[int(row.attrib["r"])] = values
            sheets[sheet.attrib["name"]] = rows
        return sheets


def table(sheets, sheet_name):
    if sheet_name not in sheets:
        fail(f"Missing worksheet: {sheet_name}")
    rows = sheets[sheet_name]
    headers = rows.get(5, {})
    columns = {value: index for index, value in headers.items() if value}
    if not columns:
        fail(f"Missing row-5 headers in worksheet: {sheet_name}")
    records = []
    for row_number, values in sorted(rows.items()):
        if row_number < 6:
            continue
        record = {
            header: values.get(index, "").strip()
            for header, index in columns.items()
        }
        if any(record.values()):
            records.append(record)
    return records


def required(record, key, context):
    value = record.get(key, "").strip()
    if not value:
        fail(f"Missing {key!r} in {context}")
    return value


def integer(value, context):
    try:
        return int(float(value))
    except (TypeError, ValueError):
        fail(f"Expected a number in {context}; got {value!r}")


def build_data(sheets):
    topic_rows = table(sheets, "נושאים")
    lesson_rows = table(sheets, "שיעורים")
    concept_rows = table(sheets, "מושגים")
    task_rows = table(sheets, "משימות")
    challenge_rows = table(sheets, "אתגר")
    interface_rows = table(sheets, "ממשק")
    teacher_rows = table(sheets, "למורה")
    mapping_rows = table(sheets, "מפת מעבר")

    topics = []
    for row in topic_rows:
        topics.append(
            {
                "id": required(row, "נושא", "topic"),
                "icon": required(row, "סמל", "topic"),
                "title": required(row, "כותרת הכרטיס", "topic"),
                "opening": required(row, "שאלה לפתיחת הנושא", "topic"),
                "summary": required(row, "סיכום לילדים", "topic"),
                "endQuestion": required(row, "שאלה לשיחה בסוף הנושא", "topic"),
            }
        )
    expected_topic_ids = {f"U{number:02d}" for number in range(1, 11)}
    if {topic["id"] for topic in topics} != expected_topic_ids:
        fail("Topic IDs must be U01 through U10, without duplicates")

    lessons = []
    for row in lesson_rows:
        lesson_id = required(row, "שיעור", "lesson")
        lesson_type = required(row, "סוג", lesson_id)
        lessons.append(
            {
                "id": lesson_id,
                "topicId": required(row, "נושא", lesson_id),
                "order": integer(required(row, "סדר", lesson_id), lesson_id),
                "type": lesson_type,
                "optional": "העשרה" in lesson_type,
                "icon": required(row, "סמל", lesson_id),
                "title": required(row, "כותרת השיעור", lesson_id),
                "opening": required(row, "פתיחה", lesson_id),
                "explanations": [
                    required(row, "הסבר ראשון", lesson_id),
                    required(row, "הסבר שני", lesson_id),
                ],
            }
        )
    lessons.sort(key=lambda lesson: (lesson["topicId"], lesson["order"], lesson["id"]))

    by_lesson = {lesson["id"]: lesson for lesson in lessons}
    if len(by_lesson) != len(lessons):
        fail("Lesson IDs must be unique")
    expected_lesson_ids = {f"D{number:02d}" for number in range(1, 51)}
    if set(by_lesson) != expected_lesson_ids:
        fail("Lesson IDs must be D01 through D50")

    for row in concept_rows:
        lesson_id = required(row, "שיעור", "concept")
        if lesson_id not in by_lesson:
            fail(f"Concept references unknown lesson {lesson_id}")
        by_lesson[lesson_id].setdefault("concepts", []).append(
            {
                "key": required(row, "מפתח", lesson_id),
                "term": required(row, "המושג שליד הריבוע", lesson_id),
                "definition": required(row, "פירוש שנפתח בלחיצה", lesson_id),
                "example": required(row, "דוגמה למשחק ההתאמה", lesson_id),
            }
        )

    tasks_by_lesson = {}
    for row in task_rows:
        lesson_id = required(row, "שיעור", "task")
        if lesson_id in tasks_by_lesson:
            fail(f"Duplicate task content for {lesson_id}")
        tasks_by_lesson[lesson_id] = {
            "activity": required(row, "משימה בשלב השני", lesson_id),
            "openQuestion": required(row, "שאלה פתוחה בשלב השלישי", lesson_id),
            "sampleAnswer": required(row, "תשובה לדוגמה לפי בקשה", lesson_id),
            "selfEvaluation": required(row, "משפט ליד תיבת ההערכה העצמית", lesson_id),
        }

    challenges_by_lesson = {}
    for row in challenge_rows:
        lesson_id = required(row, "שיעור", "challenge")
        if lesson_id in challenges_by_lesson:
            fail(f"Duplicate challenge content for {lesson_id}")
        answer_key = required(row, "מפתח", lesson_id)
        answer_key = {
            "\u05d0": "A",
            "\u05d1": "B",
            "\u05d2": "C",
        }.get(answer_key, answer_key)
        challenges_by_lesson[lesson_id] = {
            "question": required(row, "שאלת בחירה", lesson_id),
            "options": [
                required(row, "אפשרות א", lesson_id),
                required(row, "אפשרות ב", lesson_id),
                required(row, "אפשרות ג", lesson_id),
            ],
            "correct": answer_key,
            "hint": required(row, "רמז לאחר ניסיון ראשון", lesson_id),
            "explanation": required(row, "הסבר לאחר פתרון", lesson_id),
        }

    teacher_by_lesson = {}
    for row in teacher_rows:
        lesson_id = required(row, "שיעור", "teacher note")
        if lesson_id in teacher_by_lesson:
            fail(f"Duplicate teacher notes for {lesson_id}")
        teacher_by_lesson[lesson_id] = {
            "goal": required(row, "מטרה לשיעור", lesson_id),
            "prompt": required(row, "הנחיה ייחודית לשיעור", lesson_id),
        }

    for lesson in lessons:
        lesson_id = lesson["id"]
        concepts = lesson.get("concepts", [])
        if len(concepts) != 3 or len({item["key"] for item in concepts}) != 3:
            fail(f"{lesson_id} must have exactly three uniquely keyed concepts")
        for key, source in (
            ("task", tasks_by_lesson),
            ("challenge", challenges_by_lesson),
            ("teacher", teacher_by_lesson),
        ):
            if lesson_id not in source:
                fail(f"{lesson_id} is missing {key} content")
            lesson[key] = source[lesson_id]
        challenge = lesson["challenge"]
        if challenge["correct"] not in ("A", "B", "C"):
            fail(f"{lesson_id} has an invalid challenge answer key")

    topic_ids = {topic["id"] for topic in topics}
    for lesson in lessons:
        if lesson["topicId"] not in topic_ids:
            fail(f"{lesson['id']} references unknown topic {lesson['topicId']}")

    interface = {}
    for row in interface_rows:
        key = required(row, "מפתח", "interface text")
        if key in interface:
            fail(f"Duplicate interface key: {key}")
        interface[key] = required(row, "הנוסח באתר", key)
    interface.update(EDITORIAL_OVERRIDES)

    legacy_mapping = []
    seen_mapping_pairs = set()
    for row in mapping_rows:
        lesson_id = required(row, "שיעור חדש", "legacy mapping")
        if lesson_id not in by_lesson:
            fail(f"Legacy map references unknown lesson {lesson_id}")
        old_number = integer(required(row, "מספר קודם", "legacy mapping"), "old lesson number")
        mapping_pair = (old_number, lesson_id)
        if old_number < 1 or old_number > 66 or mapping_pair in seen_mapping_pairs:
            fail(f"Invalid or duplicate legacy mapping for lesson {old_number}")
        if required(row, "נושא", lesson_id) != by_lesson[lesson_id]["topicId"]:
            fail(f"Legacy mapping topic does not match {lesson_id}")
        seen_mapping_pairs.add(mapping_pair)
        legacy_mapping.append(
            {
                "oldNumber": old_number,
                "oldTitle": required(row, "כותרת באתר המקורי", "legacy mapping"),
                "lessonId": lesson_id,
                "topicId": by_lesson[lesson_id]["topicId"],
                "changeType": required(row, "טיפול", lesson_id),
                "note": required(row, "הנחיה לעורכי התוכן", lesson_id),
            }
        )

    if len(topics) != 10 or len(lessons) != 50:
        fail(f"Expected 10 topics and 50 lessons; found {len(topics)} and {len(lessons)}")
    if sum(not lesson["optional"] for lesson in lessons) != 40:
        fail("Expected exactly 40 base lessons")
    if sum(lesson["optional"] for lesson in lessons) != 10:
        fail("Expected exactly 10 enrichment lessons")
    if len(concept_rows) != 150:
        fail(f"Expected 150 concepts; found {len(concept_rows)}")
    if len(tasks_by_lesson) != 50 or len(challenges_by_lesson) != 50:
        fail("Expected task and challenge content for all 50 lessons")
    if len(teacher_by_lesson) != 50 or len(legacy_mapping) != 66:
        fail("Expected teacher notes for 50 lessons and 66 legacy mappings")
    if len(interface) < 100:
        fail(f"Interface sheet appears incomplete; found {len(interface)} messages")

    return {
        "source": "specs/input/ניצוץ-אפיון-מלל.xlsx",
        "topics": topics,
        "lessons": lessons,
        "interface": interface,
        "legacyMapping": sorted(legacy_mapping, key=lambda item: item["oldNumber"]),
    }


def main():
    sources = list(SOURCE_DIR.glob("*.xlsx"))
    if len(sources) != 1:
        fail(f"Expected exactly one workbook in {SOURCE_DIR}; found {len(sources)}")
    data = build_data(read_workbook(sources[0]))
    serialized = json.dumps(data, ensure_ascii=False, indent=2)
    serialized = serialized.replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    OUTPUT.write_text(
        "window.SCIENCE_GRADE4_SPEC = " + serialized + ";\n",
        encoding="utf-8",
    )
    print(
        "Imported {lessons} lessons ({base} base, {optional} enrichment), "
        "{topics} topics, {messages} interface messages, and {legacy} legacy mappings."
        .format(
            lessons=len(data["lessons"]),
            base=sum(not lesson["optional"] for lesson in data["lessons"]),
            optional=sum(lesson["optional"] for lesson in data["lessons"]),
            topics=len(data["topics"]),
            messages=len(data["interface"]),
            legacy=len(data["legacyMapping"]),
        )
    )


if __name__ == "__main__":
    try:
        main()
    except (KeyError, OSError, ValueError, zipfile.BadZipFile) as error:
        print(f"Grade 4 workbook import failed: {error}", file=sys.stderr)
        sys.exit(1)
