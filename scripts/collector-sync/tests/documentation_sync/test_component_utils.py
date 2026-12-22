"""Tests for component_utils and ComponentDataGenerator null-metadata handling."""

from documentation_sync import component_utils
from documentation_sync.component_data_generator import ComponentDataGenerator
from documentation_sync.metadata_diagnostics import MetadataDiagnostics


class TestComponentUtilsNullHandling:
    """Verify component_utils handles None values from YAML safely."""

    def test_get_distributions_with_null_fields(self) -> None:
        assert component_utils.get_distributions({"name": "a", "metadata": None}) == ["contrib"]
        assert component_utils.get_distributions(
            {"name": "a", "source_repo": "core", "metadata": {"status": None}}
        ) == ["core"]
        assert component_utils.get_distributions(
            {"name": "a", "metadata": {"status": {"distributions": None}}}
        ) == ["contrib"]

    def test_get_stability_by_signal_with_null_fields(self) -> None:
        diagnostics = MetadataDiagnostics()

        assert (
            component_utils.get_stability_by_signal(
                {}, {"name": "nometa", "metadata": None}, "receiver", diagnostics
            )
            == {}
        )
        assert (
            component_utils.get_stability_by_signal(
                {"status": None},
                {"name": "nostatus", "metadata": {"status": None}},
                "receiver",
                diagnostics,
            )
            == {}
        )
        assert (
            component_utils.get_stability_by_signal(
                {"status": {"stability": None}},
                {"name": "nostab", "metadata": {"status": {"stability": None}}},
                "receiver",
                diagnostics,
            )
            == {}
        )

        assert [issue.issue_type for issue in diagnostics.issues] == [
            "missing_metadata",
            "missing_status",
            "missing_stability",
        ]

    def test_is_unmaintained_with_null_fields(self) -> None:
        assert component_utils.is_unmaintained({"name": "a", "metadata": None}) is False
        assert component_utils.is_unmaintained({"name": "a", "metadata": {"status": None}}) is False
        assert (
            component_utils.is_unmaintained(
                {"name": "a", "metadata": {"status": {"stability": None}}}
            )
            is False
        )


class TestComponentDataGeneratorNullHandling:
    """Verify ComponentDataGenerator handles None metadata safely."""

    def test_generate_component_data_with_null_metadata(self) -> None:
        generator = ComponentDataGenerator()
        data = generator._generate_component_data(
            {"name": "testreceiver", "source_repo": "core", "metadata": None},
            "receiver",
        )

        assert data["name"] == "testreceiver"
        assert data["display_name"] == "testreceiver"
        assert data["repo"] == "core"
        assert data["distributions"] == ["core"]
        assert data["stability"] == {}
