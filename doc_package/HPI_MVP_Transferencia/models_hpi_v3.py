"""
Django model draft for HPI cylinder evaluation MVP.

Important:
- Validate against the approved HPI-OP-F004 template and HPI policies before production.
- Use PostgreSQL in production.
- Keep issued documents immutable; edits create a new revision/emission.
"""
import uuid
from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class WorkOrder(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    number = models.CharField(max_length=80, db_index=True)
    source_system = models.CharField(max_length=80, blank=True)
    customer_name = models.CharField(max_length=200, blank=True)
    customer_reference = models.CharField(max_length=120, blank=True)

    class Meta:
        indexes = [models.Index(fields=["number", "source_system"])]
        # Confirmar ámbito de unicidad de OT si se repite entre sistemas/sedes.
        ordering = ["number"]

    def __str__(self):
        return self.number


def next_evaluation_code():
    """Global EV sequence: never resets by year and never reuses allocated numbers.
    Implement with a transaction-safe DB sequence/counter compatible with the selected DB.
    Never use MAX()+1. Width is minimum 4 digits, not a 9999 ceiling.
    This helper remains intentionally unimplemented in this design draft.
    """
    raise NotImplementedError("Implement atomic EV-#### allocation before enabling creation.")


class Evaluation(TimeStampedModel):
    class Status(models.TextChoices):
        DRAFT = "draft", "Borrador"
        IN_REVIEW = "in_review", "En revisión"
        OBSERVED = "observed", "Observada"
        APPROVED = "approved", "Aprobada"
        ISSUED = "issued", "Emitida"
        ARCHIVED = "archived", "Archivada"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation_code = models.CharField(max_length=20, unique=True, editable=False, db_index=True)  # EV-0001
    work_order = models.ForeignKey(WorkOrder, on_delete=models.PROTECT, related_name="evaluations")
    # HPI confirmed CIL is an internal code assigned by HPI; preserve it as text.
    cylinder_identifier = models.CharField(max_length=120, help_text="Código interno CIL asignado por HPI; conservar como texto.")
    cylinder_identifier_normalized = models.CharField(max_length=120, help_text="Normalización única de CIL para la clave OT + CIL.")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT, db_index=True)
    revision_no = models.PositiveIntegerField(default=1)
    evaluated_at = models.DateTimeField(null=True, blank=True)
    evaluator = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.PROTECT,
        related_name="hpi_evaluations_performed"
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.PROTECT,
        related_name="hpi_evaluations_reviewed"
    )
    # Backend permissions: Evaluator evaluates; Reviewer reviews/approves;
    # either role may issue after approval and reopen with a mandatory reason.
    attention_to = models.CharField(max_length=200, blank=True)
    guide_number = models.CharField(max_length=120, blank=True)
    customer_reference = models.CharField(max_length=120, blank=True)
    component_description = models.CharField(max_length=250, blank=True)
    component_brand = models.CharField(max_length=120, blank=True)
    component_model = models.CharField(max_length=120, blank=True)
    component_serial_number = models.CharField(max_length=120, blank=True)
    component_part_number = models.CharField(max_length=120, blank=True)
    operating_hours = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True,
                                          validators=[MinValueValidator(0)])
    application = models.CharField(max_length=200, blank=True)
    reception_notes = models.TextField(blank=True)
    conclusion_text = models.TextField(blank=True)
    machine_description = models.CharField(max_length=250, blank=True)
    machine_brand = models.CharField(max_length=120, blank=True)
    machine_model = models.CharField(max_length=120, blank=True)
    machine_serial_number = models.CharField(max_length=120, blank=True)
    machine_customer_reference = models.CharField(max_length=120, blank=True)
    machine_hour_meter = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True,
                                              validators=[MinValueValidator(0)])
    last_review_note = models.TextField(blank=True)
    # Optimistic concurrency token; increment on every successful business update.
    lock_version = models.PositiveIntegerField(default=1)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["work_order", "cylinder_identifier_normalized"],
                name="uniq_hpi_ot_cylinder_eval",
            ),
        ]
        indexes = [
            models.Index(fields=["work_order", "status"]),
            models.Index(fields=["component_serial_number"]),
        ]
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.evaluation_code} — {self.work_order.number} / {self.cylinder_identifier}"


class EvaluationRevision(TimeStampedModel):
    """Immutable snapshot of the report payload for each meaningful revision."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.PROTECT, related_name="revisions")
    revision_no = models.PositiveIntegerField()
    payload = models.JSONField()
    reason = models.TextField(blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.PROTECT)
    is_approved_snapshot = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["evaluation", "revision_no"], name="uniq_eval_revision_no")
        ]
        ordering = ["evaluation_id", "revision_no"]


class MachineSnapshot(TimeStampedModel):
    """Optional explicit snapshot if machine data is managed independently from evaluation."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.PROTECT, related_name="machine_snapshots")
    revision_no = models.PositiveIntegerField()
    description = models.CharField(max_length=250, blank=True)
    brand = models.CharField(max_length=120, blank=True)
    model = models.CharField(max_length=120, blank=True)
    serial_number = models.CharField(max_length=120, blank=True)
    customer_reference = models.CharField(max_length=120, blank=True)
    hour_meter = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["evaluation", "revision_no"], name="uniq_machine_snapshot_revision")
        ]


class CatalogVersion(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    catalog_name = models.CharField(max_length=80)
    version = models.CharField(max_length=40)
    source_document = models.CharField(max_length=200, blank=True)
    effective_from = models.DateField(null=True, blank=True)
    approved_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                    on_delete=models.PROTECT, related_name="hpi_catalog_approvals")
    is_active = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["catalog_name", "version"], name="uniq_catalog_version")
        ]


class ComponentZone(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=120)
    component_type = models.CharField(max_length=80, blank=True)
    catalog_version = models.ForeignKey(CatalogVersion, null=True, blank=True,
                                        on_delete=models.PROTECT, related_name="zones")
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]


class FindingCatalogItem(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=60)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    catalog_version = models.ForeignKey(CatalogVersion, on_delete=models.PROTECT, related_name="findings")
    active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["code", "catalog_version"], name="uniq_finding_code_catalog_version")
        ]


class EvaluationFinding(TimeStampedModel):
    class RecommendationDecision(models.TextChoices):
        PENDING = "pending", "Pendiente"
        ACCEPTED = "accepted", "Aceptada"
        EDITED = "edited", "Editada"
        REJECTED = "rejected", "Rechazada"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.PROTECT, related_name="findings")
    zone = models.ForeignKey(ComponentZone, null=True, blank=True, on_delete=models.PROTECT)
    catalog_item = models.ForeignKey(FindingCatalogItem, null=True, blank=True, on_delete=models.PROTECT)
    description = models.TextField()
    severity = models.CharField(max_length=30, blank=True)
    recommendation_suggested = models.TextField(blank=True)
    recommendation_final = models.TextField(blank=True)
    recommendation_decision = models.CharField(max_length=12, choices=RecommendationDecision.choices,
                                               default=RecommendationDecision.PENDING)
    decision_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.PROTECT,
                                    related_name="hpi_recommendation_decisions")
    decision_at = models.DateTimeField(null=True, blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "created_at"]
        indexes = [models.Index(fields=["evaluation", "sort_order"])]


class DimensionalCharacteristic(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=80)
    name = models.CharField(max_length=160)
    component_type = models.CharField(max_length=80)
    unit_code = models.CharField(max_length=20, blank=True)
    catalog_version = models.ForeignKey(CatalogVersion, null=True, blank=True,
                                        on_delete=models.PROTECT, related_name="characteristics")
    active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["code", "catalog_version"], name="uniq_dim_char_version")
        ]


class Measurement(TimeStampedModel):
    class Result(models.TextChoices):
        RECORDED = "recorded", "Registrada"
        REQUIRES_REVIEW = "requires_review", "Requiere revisión técnica"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.PROTECT, related_name="measurements")
    finding = models.ForeignKey(EvaluationFinding, null=True, blank=True, on_delete=models.PROTECT,
                                related_name="measurements")
    characteristic = models.ForeignKey(DimensionalCharacteristic, on_delete=models.PROTECT,
                                       related_name="measurements")
    location_label = models.CharField(max_length=120, blank=True)
    measured_value = models.DecimalField(max_digits=16, decimal_places=5, null=True, blank=True)
    unit_code = models.CharField(max_length=20, choices=[("mm", "mm"), ("in", "in"), ("psi", "psi")])
    # No tolerances are recorded in the MVP report.
    result = models.CharField(max_length=20, choices=Result.choices, default=Result.RECORDED)
    method = models.CharField(max_length=160, blank=True)
    instrument_id = models.CharField(max_length=120, blank=True)
    notes = models.TextField(blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "created_at"]
        indexes = [models.Index(fields=["evaluation", "characteristic"])]


class PartLine(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.PROTECT, related_name="parts")
    line_number = models.PositiveIntegerField()
    description = models.CharField(max_length=250)
    part_number = models.CharField(max_length=120, blank=True)
    quantity = models.DecimalField(max_digits=12, decimal_places=3, validators=[MinValueValidator(0.001)])
    unit = models.CharField(max_length=30, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["evaluation", "line_number"], name="uniq_part_line_number")
        ]
        ordering = ["line_number"]


class WorkScopeLine(TimeStampedModel):
    class ScopeType(models.TextChoices):
        MACHINING = "machining", "Maquinado"
        RECOVERY = "recovery", "Recuperación"
        OTHER = "other", "Otro"

    class ScopeStatus(models.TextChoices):
        PROPOSED = "proposed", "Propuesto"
        APPROVED = "approved", "Aprobado"
        EXECUTED = "executed", "Ejecutado"
        REJECTED = "rejected", "Rechazado"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.PROTECT, related_name="work_scope_lines")
    scope_type = models.CharField(max_length=20, choices=ScopeType.choices)
    status = models.CharField(max_length=20, choices=ScopeStatus.choices, default=ScopeStatus.PROPOSED)
    description = models.TextField()
    quantity = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True)
    unit = models.CharField(max_length=30, blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "created_at"]


class PhotoEvidence(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.PROTECT, related_name="photos")
    finding = models.ForeignKey(EvaluationFinding, null=True, blank=True, on_delete=models.PROTECT,
                                related_name="photos")
    storage_key = models.CharField(max_length=500)
    original_filename = models.CharField(max_length=255, blank=True)
    content_type = models.CharField(max_length=100, blank=True)
    sha256 = models.CharField(max_length=64)
    caption = models.CharField(max_length=250, blank=True)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.PROTECT)
    uploaded_at = models.DateTimeField(auto_now_add=True)


class ReviewEvent(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.PROTECT, related_name="review_events")
    from_status = models.CharField(max_length=20, choices=Evaluation.Status.choices, blank=True)
    to_status = models.CharField(max_length=20, choices=Evaluation.Status.choices)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    note = models.TextField(blank=True)
    revision_no = models.PositiveIntegerField()


class GeneratedDocument(TimeStampedModel):
    class Format(models.TextChoices):
        DOCX = "docx", "DOCX"
        PDF = "pdf", "PDF"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.PROTECT, related_name="documents")
    revision = models.ForeignKey(EvaluationRevision, null=True, blank=True, on_delete=models.PROTECT,
                                 related_name="documents")
    format = models.CharField(max_length=4, choices=Format.choices)
    version_number = models.PositiveIntegerField()
    storage_key = models.CharField(max_length=500)
    sha256 = models.CharField(max_length=64)
    template_code = models.CharField(max_length=40, default="HPI-OP-F004")
    template_revision = models.CharField(max_length=40, blank=True)
    generated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    generated_at = models.DateTimeField(auto_now_add=True)
    approved_content_hash = models.CharField(max_length=64)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["evaluation", "version_number", "format"],
                name="uniq_eval_doc_version_format",
            )
        ]
        ordering = ["-generated_at"]


class AuditEvent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    occurred_at = models.DateTimeField(auto_now_add=True, db_index=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.PROTECT)
    action = models.CharField(max_length=80)
    entity_type = models.CharField(max_length=100)
    entity_id = models.CharField(max_length=80)
    correlation_id = models.UUIDField(null=True, blank=True, db_index=True)
    before_data = models.JSONField(null=True, blank=True)
    after_data = models.JSONField(null=True, blank=True)
    reason = models.TextField(blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["entity_type", "entity_id", "occurred_at"]),
            models.Index(fields=["actor", "occurred_at"]),
        ]
