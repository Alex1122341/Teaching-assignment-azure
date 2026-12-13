import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "tools" / "azure_sql_migration" / "session_time_corrections.json"


class SessionTimeCorrectionEvidenceTests(unittest.TestCase):
    def test_default_manifest_is_sourced_from_the_owner_24h_csv_not_the_superseded_proposal(self):
        # BETA-R4D-9J2: retiring the obsolete 423-entry live-repair default is the whole
        # point of this task. Keep the authoritative manifest distinct from the older proposal.
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        self.assertEqual(manifest["format"], "paws-session-time-corrections-v1")
        csv = manifest["generatedFrom"]["csv"]
        self.assertEqual(csv["fileName"], "PAWS_Faculty_Summaries_SQL_24h.csv")
        self.assertEqual(
            csv["sha256"],
            "de62f81cfed0bcd3a79f70a34bc6a6c352a2b68770fafa52c0516ce614ad4cde",
        )
        # every entry must cite the owner CSV as its source, keyed by an existing SessionId
        for item in manifest["corrections"]:
            self.assertEqual(item["source"], "PAWS_Faculty_Summaries_SQL_24h.csv")
            self.assertTrue(item["sessionId"])
            self.assertRegex(item["newStart"], r"^\d{2}:\d{2}:\d{2}$")
            self.assertLess(item["newStart"], item["newEnd"])

    def test_superseded_423_manifest_is_retained_only_as_history(self):
        history = (
            ROOT
            / "tools"
            / "azure_sql_migration"
            / "corrections_history"
            / "session_time_corrections_423_superseded.json"
        )
        self.assertTrue(history.exists(), "superseded 423 manifest should be preserved as history")
        doc = json.loads(history.read_text(encoding="utf-8"))
        self.assertEqual(len(doc["corrections"]), 423)
        # The archived inferred corrections must remain distinct from the reviewed manifest.
        self.assertNotEqual(history.resolve(), MANIFEST.resolve())


if __name__ == "__main__":
    unittest.main()
