import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / ".github/workflows/azure-sql-migration-test.yml"

class LegacyAzureLabRetirement(unittest.TestCase):
    def test_lab_write_and_token_tools_are_not_in_the_active_tree(self):
        paths = (
            "tools/load_paws_azure_sql_empty.ps1",
            "tools/plan_paws_azure_sql_reset.ps1",
            "tools/reset_paws_azure_sql_exact.ps1",
            "tools/repair_paws_session_times.ps1",
            "tools/azure_sql_migration/sql_access.ps1",
        )
        for relative in paths:
            with self.subTest(path=relative):
                self.assertFalse((ROOT / relative).exists())
                self.assertNotIn(relative, WORKFLOW.read_text())

    def test_cloud_independent_migration_and_data_evidence_remain_tested(self):
        workflow = WORKFLOW.read_text()
        self.assertIn('contents: read', workflow)
        self.assertIn('test_*.py', workflow)
        self.assertNotIn('azure/login', workflow)
        self.assertNotIn('secrets.', workflow)
        for relative in (
            "database/azure-sql", "tools/azure_sql_migration/session_time_corrections.json",
            "tools/build_azure_sql_import.py", "tools/reconcile_session_times.py",
        ):
            self.assertTrue((ROOT / relative).exists(), relative)
