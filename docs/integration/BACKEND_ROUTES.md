# Annexe — routes du backend S&E

Généré le 9 décembre 2026 depuis les contrôleurs (`S-E-BACKEND/src/main/java/com/ong/se/**/api`).
Les permissions exactes se lisent dans Swagger (`/swagger-ui.html`) ou dans les annotations `@PreAuthorize`.
**428 routes, 45 contrôleurs.**


## BeneficiaryController

| Méthode | Route |
|---|---|
| GET | `/api/v1/beneficiaries` |
| GET | `/api/v1/beneficiaries/search` |
| GET | `/api/v1/beneficiaries/statistics/unique` |
| GET | `/api/v1/beneficiaries/export` |
| POST | `/api/v1/beneficiaries` |
| GET | `/api/v1/beneficiaries/{beneficiaryId}` |
| PATCH | `/api/v1/beneficiaries/{beneficiaryId}` |
| PATCH | `/api/v1/beneficiaries/{beneficiaryId}/status` |
| GET | `/api/v1/beneficiaries/{beneficiaryId}/history` |
| GET | `/api/v1/beneficiaries/{beneficiaryId}/timeline` |
| GET | `/api/v1/beneficiaries/{beneficiaryId}/projects` |
| POST | `/api/v1/beneficiaries/{beneficiaryId}/projects` |
| PATCH | `/api/v1/beneficiaries/{beneficiaryId}/projects/{enrollmentId}` |
| DELETE | `/api/v1/beneficiaries/{beneficiaryId}/projects/{enrollmentId}` |
| POST | `/api/v1/beneficiaries/{beneficiaryId}/merge` |
| POST | `/api/v1/beneficiaries/duplicate-check` |
| POST | `/api/v1/beneficiaries/duplicates/signal` |
| GET | `/api/v1/beneficiaries/duplicates` |
| GET | `/api/v1/beneficiaries/duplicates/{caseId}` |
| POST | `/api/v1/beneficiaries/duplicates/{caseId}/resolve` |
| GET | `/api/v1/households` |
| GET | `/api/v1/households/export` |
| POST | `/api/v1/households` |
| GET | `/api/v1/households/{householdId}` |
| PATCH | `/api/v1/households/{householdId}` |
| PATCH | `/api/v1/households/{householdId}/status` |
| GET | `/api/v1/households/{householdId}/members` |
| POST | `/api/v1/households/{householdId}/members` |
| DELETE | `/api/v1/households/{householdId}/members/{memberId}` |
| GET | `/api/v1/households/{householdId}/history` |
| GET | `/api/v1/households/{householdId}/timeline` |
| POST | `/api/v1/households/{householdId}/split` |
| POST | `/api/v1/households/{householdId}/transfer-member` |
| GET | `/api/v1/households/{householdId}/lineage` |
| GET | `/api/v1/interventions` |
| POST | `/api/v1/interventions` |
| GET | `/api/v1/interventions/{interventionId}` |
| PATCH | `/api/v1/interventions/{interventionId}` |
| POST | `/api/v1/interventions/{interventionId}/submit` |
| POST | `/api/v1/interventions/{interventionId}/validate` |
| POST | `/api/v1/interventions/{interventionId}/reject` |
| GET | `/api/v1/interventions/{interventionId}/history` |

## ErasureController

| Méthode | Route |
|---|---|
| GET | `/api/v1/privacy/erasure-requests` |
| POST | `/api/v1/privacy/erasure-requests` |
| POST | `/api/v1/privacy/erasure-requests/{id}/approve` |
| POST | `/api/v1/privacy/erasure-requests/{id}/execute` |

## AttachmentController

| Méthode | Route |
|---|---|
| POST | `/api/v1/attachments/upload-init` |
| POST | `/api/v1/attachments/upload` |
| PUT | `/api/v1/attachments/{attachmentId}/chunks/{chunkNo}` |
| POST | `/api/v1/attachments/{attachmentId}/complete` |
| GET | `/api/v1/attachments/{attachmentId}` |
| GET | `/api/v1/attachments/{attachmentId}/download` |
| DELETE | `/api/v1/attachments/{attachmentId}` |

## FormController

| Méthode | Route |
|---|---|
| GET | `/api/v1/forms` |
| POST | `/api/v1/forms` |
| GET | `/api/v1/forms/{formId}` |
| PATCH | `/api/v1/forms/{formId}` |
| POST | `/api/v1/forms/{formId}/questions` |
| PATCH | `/api/v1/forms/{formId}/questions/{questionId}` |
| DELETE | `/api/v1/forms/{formId}/questions/{questionId}` |
| POST | `/api/v1/forms/{formId}/validate` |
| POST | `/api/v1/forms/{formId}/publish` |
| GET | `/api/v1/forms/{formId}/versions` |
| GET | `/api/v1/forms/{formId}/offline-package` |
| POST | `/api/v1/forms/{formId}/archive` |
| POST | `/api/v1/forms/{formId}/expire` |
| POST | `/api/v1/forms/{formId}/reactivate` |
| GET | `/api/v1/forms/{formId}/status` |

## ImportController

| Méthode | Route |
|---|---|
| POST | `/api/v1/imports/collections` |
| GET | `/api/v1/imports/collections/{jobId}` |

## SubmissionController

| Méthode | Route |
|---|---|
| GET | `/api/v1/submissions` |
| POST | `/api/v1/submissions` |
| GET | `/api/v1/submissions/{submissionId}` |
| GET | `/api/v1/submissions/{submissionId}/attachments` |
| PATCH | `/api/v1/submissions/{submissionId}/draft` |
| POST | `/api/v1/submissions/{submissionId}/submit` |
| POST | `/api/v1/submissions/{submissionId}/validate-supervisor` |
| POST | `/api/v1/submissions/{submissionId}/validate` |
| POST | `/api/v1/submissions/{submissionId}/reject` |
| POST | `/api/v1/submissions/{submissionId}/request-correction` |
| POST | `/api/v1/submissions/{submissionId}/corrections` |
| GET | `/api/v1/submissions/{submissionId}/history` |

## SyncController

| Méthode | Route |
|---|---|
| POST | `/api/v1/sync/batch` |
| GET | `/api/v1/sync/status` |

## DashboardController

| Méthode | Route |
|---|---|
| GET | `/api/v1/dashboards/overview` |
| GET | `/api/v1/dashboards/portfolio` |
| GET | `/api/v1/dashboards/projects/{projectId}` |
| GET | `/api/v1/dashboards/me` |
| GET | `/api/v1/dashboards/filters` |
| GET | `/api/v1/dashboards/indicators` |
| GET | `/api/v1/dashboards/activities` |
| GET | `/api/v1/dashboards/beneficiaries` |
| GET | `/api/v1/dashboards/risks` |
| GET | `/api/v1/dashboards/evaluations` |
| GET | `/api/v1/dashboards/geography` |
| GET | `/api/v1/dashboards/zones` |
| GET | `/api/v1/dashboards/periods` |
| GET | `/api/v1/dashboards/series` |
| GET | `/api/v1/dashboards/breakdown` |
| GET | `/api/v1/dashboards/budget` |
| GET | `/api/v1/dashboards/trends` |
| POST | `/api/v1/dashboards/export` |
| GET | `/api/v1/dashboards/exports/{jobId}` |
| GET | `/api/v1/dashboards/exports/{jobId}/download` |

## DocumentController

| Méthode | Route |
|---|---|
| GET | `/api/v1/documents` |
| POST | `/api/v1/documents` |
| POST | `/api/v1/documents/upload-init` |
| PUT | `/api/v1/documents/{documentId}/content` |
| PUT | `/api/v1/documents/{documentId}/content/append` |
| POST | `/api/v1/documents/{documentId}/finalize` |
| GET | `/api/v1/documents/{documentId}/upload-status` |
| POST | `/api/v1/documents/{documentId}/upload-abort` |
| GET | `/api/v1/documents/{documentId}` |
| GET | `/api/v1/documents/{documentId}/preview` |
| GET | `/api/v1/documents/{documentId}/download-url` |
| POST | `/api/v1/documents/{documentId}/versions` |
| GET | `/api/v1/documents/{documentId}/versions` |
| GET | `/api/v1/documents/{documentId}/history` |
| GET | `/api/v1/documents/{documentId}/versions/compare` |
| GET | `/api/v1/documents/{documentId}/versions/{versionId}/download-url` |
| PATCH | `/api/v1/documents/{documentId}/metadata` |
| POST | `/api/v1/documents/{documentId}/archive` |
| POST | `/api/v1/documents/{documentId}/restore` |
| GET | `/api/v1/documents/search` |
| GET | `/api/v1/documents/{documentId}/integrity` |
| DELETE | `/api/v1/documents/{documentId}` |
| GET | `/api/v1/documents/download` |

## EvaluationController

| Méthode | Route |
|---|---|
| GET | `/api/v1/evaluations` |
| POST | `/api/v1/evaluations` |
| GET | `/api/v1/evaluations/{evaluationId}` |
| PATCH | `/api/v1/evaluations/{evaluationId}` |
| POST | `/api/v1/evaluations/{evaluationId}/start` |
| POST | `/api/v1/evaluations/{evaluationId}/submit` |
| POST | `/api/v1/evaluations/{evaluationId}/reject` |
| POST | `/api/v1/evaluations/{evaluationId}/approve` |
| POST | `/api/v1/evaluations/{evaluationId}/publish` |
| GET | `/api/v1/evaluations/{evaluationId}/history` |
| GET | `/api/v1/evaluations/{evaluationId}/report` |
| GET | `/api/v1/evaluations/{evaluationId}/report-versions` |
| GET | `/api/v1/evaluations/{evaluationId}/export` |
| GET | `/api/v1/evaluations/{evaluationId}/evaluators` |
| POST | `/api/v1/evaluations/{evaluationId}/evaluators` |
| PATCH | `/api/v1/evaluations/{evaluationId}/evaluators/{evaluatorId}` |
| DELETE | `/api/v1/evaluations/{evaluationId}/evaluators/{evaluatorId}` |
| POST | `/api/v1/evaluations/{evaluationId}/criteria` |
| GET | `/api/v1/evaluations/{evaluationId}/criteria` |
| PATCH | `/api/v1/evaluation-criteria/{criterionId}` |
| POST | `/api/v1/evaluations/{evaluationId}/questions` |
| GET | `/api/v1/evaluations/{evaluationId}/questions` |
| PATCH | `/api/v1/evaluation-questions/{questionId}` |
| DELETE | `/api/v1/evaluation-questions/{questionId}` |
| POST | `/api/v1/evaluation-questions/{questionId}/response` |
| POST | `/api/v1/evaluations/{evaluationId}/methods` |
| GET | `/api/v1/evaluations/{evaluationId}/methods` |
| PATCH | `/api/v1/evaluation-methods/{methodId}` |
| DELETE | `/api/v1/evaluation-methods/{methodId}` |
| POST | `/api/v1/evaluations/{evaluationId}/findings` |
| GET | `/api/v1/evaluations/{evaluationId}/findings` |
| PATCH | `/api/v1/evaluation-findings/{findingId}` |
| DELETE | `/api/v1/evaluation-findings/{findingId}` |
| POST | `/api/v1/findings/{findingId}/evidence` |
| GET | `/api/v1/findings/{findingId}/evidence` |
| DELETE | `/api/v1/evaluation-evidence/{evidenceId}` |
| POST | `/api/v1/evaluations/{evaluationId}/recommendations` |
| GET | `/api/v1/evaluations/{evaluationId}/recommendations` |
| GET | `/api/v1/recommendations` |
| GET | `/api/v1/recommendations/summary` |
| GET | `/api/v1/recommendations/{recommendationId}` |
| PATCH | `/api/v1/recommendations/{recommendationId}` |
| POST | `/api/v1/recommendations/{recommendationId}/assign` |
| POST | `/api/v1/recommendations/{recommendationId}/progress` |
| POST | `/api/v1/recommendations/{recommendationId}/implement` |
| POST | `/api/v1/recommendations/{recommendationId}/verify` |
| POST | `/api/v1/recommendations/{recommendationId}/close` |
| POST | `/api/v1/recommendations/{recommendationId}/cancel` |
| GET | `/api/v1/recommendations/{recommendationId}/updates` |

## CorrectiveActionController

| Méthode | Route |
|---|---|
| POST | `/api/v1/corrective-actions` |
| GET | `/api/v1/corrective-actions` |
| GET | `/api/v1/corrective-actions/{id}` |
| PATCH | `/api/v1/corrective-actions/{id}` |
| POST | `/api/v1/corrective-actions/{id}/assign` |
| POST | `/api/v1/corrective-actions/{id}/update-progress` |
| POST | `/api/v1/corrective-actions/{id}/verify` |
| POST | `/api/v1/corrective-actions/{id}/close` |
| POST | `/api/v1/corrective-actions/{id}/cancel` |

## ExecutionController

| Méthode | Route |
|---|---|
| GET | `/api/v1/projects/{projectId}/execution` |
| GET | `/api/v1/activities/{activityId}/progress` |
| POST | `/api/v1/activities/{activityId}/progress` |
| PATCH | `/api/v1/progress/{progressId}` |
| POST | `/api/v1/progress/{progressId}/submit` |
| POST | `/api/v1/progress/{progressId}/validate` |
| POST | `/api/v1/progress/{progressId}/reject` |
| POST | `/api/v1/progress/{progressId}/corrective` |
| GET | `/api/v1/activities/{activityId}/timeline` |
| GET | `/api/v1/activities/overdue` |
| GET | `/api/v1/projects/{projectId}/execution/variance` |

## FieldMissionController

| Méthode | Route |
|---|---|
| POST | `/api/v1/field-missions` |
| GET | `/api/v1/projects/{projectId}/field-missions` |
| GET | `/api/v1/field-missions/{missionId}` |
| PATCH | `/api/v1/field-missions/{missionId}` |
| POST | `/api/v1/field-missions/{missionId}/status` |
| POST | `/api/v1/field-missions/{missionId}/validate` |

## HealthController

| Méthode | Route |
|---|---|
| GET | `/api/v1/health` |

## ApprovalDelegationController

| Méthode | Route |
|---|---|
| GET | `/api/v1/delegations/mine` |
| POST | `/api/v1/delegations` |
| DELETE | `/api/v1/delegations/{delegationId}` |

## AuditController

| Méthode | Route |
|---|---|
| GET | `/api/v1/audit` |
| GET | `/api/v1/audit/{eventId}` |

## AuthController

| Méthode | Route |
|---|---|
| POST | `/api/v1/auth/login` |
| POST | `/api/v1/auth/refresh` |
| POST | `/api/v1/auth/logout` |
| POST | `/api/v1/auth/sessions/revoke-all` |
| GET | `/api/v1/auth/sessions` |
| DELETE | `/api/v1/auth/sessions/{sessionId}` |
| POST | `/api/v1/auth/sessions/revoke-others` |
| GET | `/api/v1/auth/me` |

## MfaController

| Méthode | Route |
|---|---|
| POST | `/api/v1/auth/mfa/enroll` |
| POST | `/api/v1/auth/mfa/verify` |
| POST | `/api/v1/auth/mfa/disable` |
| GET | `/api/v1/auth/mfa/status` |

## PasswordController

| Méthode | Route |
|---|---|
| POST | `/api/v1/auth/forgot-password` |
| POST | `/api/v1/auth/reset-password` |
| POST | `/api/v1/auth/change-password` |

## PermissionController

| Méthode | Route |
|---|---|
| GET | `/api/v1/permissions` |

## RoleController

| Méthode | Route |
|---|---|
| GET | `/api/v1/roles` |
| POST | `/api/v1/roles` |
| GET | `/api/v1/roles/{roleId}` |
| PATCH | `/api/v1/roles/{roleId}` |
| PUT | `/api/v1/roles/{roleId}/permissions` |

## UserAdministrationController

| Méthode | Route |
|---|---|
| GET | `/api/v1/users` |
| POST | `/api/v1/users` |
| GET | `/api/v1/users/{userId}` |
| PATCH | `/api/v1/users/{userId}` |
| POST | `/api/v1/users/{userId}/activate` |
| POST | `/api/v1/users/{userId}/deactivate` |
| POST | `/api/v1/users/{userId}/unlock` |
| POST | `/api/v1/users/{userId}/roles` |
| DELETE | `/api/v1/users/{userId}/roles/{assignmentId}` |

## IndicatorController

| Méthode | Route |
|---|---|
| GET | `/api/v1/indicators` |
| GET | `/api/v1/indicators/statistics` |
| POST | `/api/v1/indicators` |
| GET | `/api/v1/indicators/{indicatorId}` |
| PATCH | `/api/v1/indicators/{indicatorId}` |
| GET | `/api/v1/indicators/{indicatorId}/targets` |
| POST | `/api/v1/indicators/{indicatorId}/targets` |
| GET | `/api/v1/indicators/{indicatorId}/disaggregations` |
| POST | `/api/v1/indicators/{indicatorId}/disaggregations` |
| PATCH | `/api/v1/indicators/{indicatorId}/disaggregations/{disaggregationId}` |
| DELETE | `/api/v1/indicators/{indicatorId}/disaggregations/{disaggregationId}` |
| POST | `/api/v1/indicators/{indicatorId}/realisations` |
| GET | `/api/v1/indicators/{indicatorId}/realisations` |
| POST | `/api/v1/indicators/{indicatorId}/recalculate` |
| GET | `/api/v1/indicators/{indicatorId}/performance` |
| GET | `/api/v1/indicators/{indicatorId}/statistics` |
| GET | `/api/v1/indicators/{indicatorId}/history` |
| GET | `/api/v1/indicators/{indicatorId}/results` |
| GET | `/api/v1/indicators/{indicatorId}/export` |

## RealisationController

| Méthode | Route |
|---|---|
| GET | `/api/v1/realisations/{realisationId}` |
| PATCH | `/api/v1/realisations/{realisationId}` |
| POST | `/api/v1/realisations/{realisationId}/validate` |
| POST | `/api/v1/realisations/{realisationId}/reject` |

## TargetController

| Méthode | Route |
|---|---|
| PATCH | `/api/v1/targets/{targetId}` |
| DELETE | `/api/v1/targets/{targetId}` |

## LogframeAssumptionController

| Méthode | Route |
|---|---|
| PATCH | `/api/v1/assumptions/{id}` |
| DELETE | `/api/v1/assumptions/{id}` |

## LogframeController

| Méthode | Route |
|---|---|
| GET | `/api/v1/logframes/{logframeId}` |
| PATCH | `/api/v1/logframes/{logframeId}` |
| POST | `/api/v1/logframes/{logframeId}/results` |
| GET | `/api/v1/logframes/{logframeId}/diagram` |
| GET | `/api/v1/logframes/{logframeId}/theory-of-change` |
| POST | `/api/v1/logframes/{logframeId}/submit` |
| POST | `/api/v1/logframes/{logframeId}/validate` |
| POST | `/api/v1/logframes/{logframeId}/return` |
| POST | `/api/v1/logframes/{logframeId}/reject` |
| POST | `/api/v1/logframes/{logframeId}/publish` |
| POST | `/api/v1/logframes/{logframeId}/versions` |
| GET | `/api/v1/logframes/{logframeId}/versions` |
| GET | `/api/v1/logframes/{logframeId}/history` |
| GET | `/api/v1/logframes/{logframeId}/export` |

## LogframeResultController

| Méthode | Route |
|---|---|
| GET | `/api/v1/results/{resultId}` |
| PATCH | `/api/v1/results/{resultId}` |
| DELETE | `/api/v1/results/{resultId}` |
| POST | `/api/v1/results/{resultId}/activities` |
| DELETE | `/api/v1/results/{resultId}/activities/{activityId}` |
| POST | `/api/v1/results/{resultId}/indicators` |
| DELETE | `/api/v1/results/{resultId}/indicators/{indicatorId}` |
| POST | `/api/v1/results/{resultId}/risks` |
| DELETE | `/api/v1/results/{resultId}/risks/{riskId}` |
| POST | `/api/v1/results/{resultId}/objectives` |
| DELETE | `/api/v1/results/{resultId}/objectives/{objectiveId}` |
| POST | `/api/v1/results/{resultId}/assumptions` |
| GET | `/api/v1/results/{resultId}/assumptions` |
| DELETE | `/api/v1/results/{resultId}/assumptions/{assumptionId}` |

## ProjectLogframeController

| Méthode | Route |
|---|---|
| GET | `/api/v1/projects/{projectId}/logframes` |
| POST | `/api/v1/projects/{projectId}/logframes` |

## ActivityController

| Méthode | Route |
|---|---|
| POST | `/api/v1/activities` |
| GET | `/api/v1/activities/{activityId}` |
| PATCH | `/api/v1/activities/{activityId}` |
| POST | `/api/v1/activities/{activityId}/assignments` |
| GET | `/api/v1/activities/{activityId}/assignments` |
| DELETE | `/api/v1/activities/{activityId}/assignments/{assignmentId}` |
| POST | `/api/v1/activities/{activityId}/complete` |
| POST | `/api/v1/activities/{activityId}/cancel` |
| GET | `/api/v1/activities/{activityId}/milestones` |
| POST | `/api/v1/activities/{activityId}/milestones` |
| PATCH | `/api/v1/activities/{activityId}/milestones/{milestoneId}` |
| POST | `/api/v1/activities/{activityId}/milestones/{milestoneId}/complete` |
| DELETE | `/api/v1/activities/{activityId}/milestones/{milestoneId}` |

## BudgetController

| Méthode | Route |
|---|---|
| GET | `/api/v1/projects/{projectId}/budget-lines` |
| POST | `/api/v1/projects/{projectId}/budget-lines` |
| PATCH | `/api/v1/projects/{projectId}/budget-lines/{lineId}` |

## ComponentController

| Méthode | Route |
|---|---|
| PATCH | `/api/v1/components/{componentId}` |
| POST | `/api/v1/components/{componentId}/subcomponents` |
| GET | `/api/v1/components/{componentId}/subcomponents` |

## DonorController

| Méthode | Route |
|---|---|
| GET | `/api/v1/donors` |
| POST | `/api/v1/donors` |
| GET | `/api/v1/donors/{donorId}` |
| PATCH | `/api/v1/donors/{donorId}` |
| POST | `/api/v1/donors/{donorId}/archive` |
| POST | `/api/v1/donors/{donorId}/restore` |

## ObjectiveController

| Méthode | Route |
|---|---|
| PATCH | `/api/v1/objectives/{objectiveId}` |

## PartnerController

| Méthode | Route |
|---|---|
| GET | `/api/v1/partners` |
| POST | `/api/v1/partners` |
| GET | `/api/v1/partners/{partnerId}` |
| PATCH | `/api/v1/partners/{partnerId}` |
| POST | `/api/v1/partners/{partnerId}/archive` |
| POST | `/api/v1/partners/{partnerId}/restore` |
| GET | `/api/v1/projects/{projectId}/partners` |
| PUT | `/api/v1/projects/{projectId}/partners` |
| POST | `/api/v1/projects/{projectId}/partners` |
| DELETE | `/api/v1/projects/{projectId}/partners/{partnerId}` |

## ProjectController

| Méthode | Route |
|---|---|
| GET | `/api/v1/projects/metadata` |
| GET | `/api/v1/projects` |
| POST | `/api/v1/projects` |
| GET | `/api/v1/projects/{projectId}` |
| PATCH | `/api/v1/projects/{projectId}` |
| GET | `/api/v1/projects/{projectId}/history` |
| POST | `/api/v1/projects/{projectId}/submit` |
| POST | `/api/v1/projects/{projectId}/approve` |
| POST | `/api/v1/projects/{projectId}/start` |
| POST | `/api/v1/projects/{projectId}/return` |
| POST | `/api/v1/projects/{projectId}/reject` |
| POST | `/api/v1/projects/{projectId}/suspend` |
| POST | `/api/v1/projects/{projectId}/resume` |
| POST | `/api/v1/projects/{projectId}/close` |
| GET | `/api/v1/projects/{projectId}/zones` |
| PUT | `/api/v1/projects/{projectId}/zones` |
| GET | `/api/v1/projects/{projectId}/team` |
| POST | `/api/v1/projects/{projectId}/team` |
| DELETE | `/api/v1/projects/{projectId}/team/{assignmentId}` |
| GET | `/api/v1/projects/{projectId}/components` |
| POST | `/api/v1/projects/{projectId}/components` |
| GET | `/api/v1/projects/{projectId}/activities` |
| GET | `/api/v1/projects/{projectId}/calendar` |
| PUT | `/api/v1/projects/{projectId}/calendar` |
| GET | `/api/v1/projects/{projectId}/objectives` |
| POST | `/api/v1/projects/{projectId}/objectives` |
| GET | `/api/v1/projects/{projectId}/summary` |
| GET | `/api/v1/projects/{projectId}/documents` |
| PATCH | `/api/v1/projects/{projectId}/progress-method` |

## ProjectShareController

| Méthode | Route |
|---|---|
| GET | `/api/v1/projects/{projectId}/shares` |
| POST | `/api/v1/projects/{projectId}/shares` |
| DELETE | `/api/v1/projects/{projectId}/shares/{shareId}` |

## SubcomponentController

| Méthode | Route |
|---|---|
| PATCH | `/api/v1/subcomponents/{id}` |

## ReferentialController

| Méthode | Route |
|---|---|
| GET | `/api/v1/referentials/regions` |
| GET | `/api/v1/referentials/regions/{regionId}` |
| GET | `/api/v1/referentials/departments` |
| GET | `/api/v1/referentials/departments/{departmentId}` |
| GET | `/api/v1/referentials/communes` |
| GET | `/api/v1/referentials/communes/{communeId}` |
| GET | `/api/v1/referentials/villages` |
| GET | `/api/v1/referentials/villages/{villageId}` |
| POST | `/api/v1/referentials/regions` |
| PATCH | `/api/v1/referentials/regions/{regionId}` |
| POST | `/api/v1/referentials/departments` |
| PATCH | `/api/v1/referentials/departments/{departmentId}` |
| POST | `/api/v1/referentials/communes` |
| PATCH | `/api/v1/referentials/communes/{communeId}` |
| POST | `/api/v1/referentials/villages` |
| PATCH | `/api/v1/referentials/villages/{villageId}` |

## RiskController

| Méthode | Route |
|---|---|
| GET | `/api/v1/risks` |
| POST | `/api/v1/risks` |
| GET | `/api/v1/risks/{riskId}` |
| PATCH | `/api/v1/risks/{riskId}` |
| GET | `/api/v1/risks/{riskId}/history` |
| POST | `/api/v1/risks/{riskId}/assessments` |
| GET | `/api/v1/risks/{riskId}/assessments` |
| POST | `/api/v1/risks/{riskId}/residual` |
| GET | `/api/v1/risks/{riskId}/residual` |
| POST | `/api/v1/risks/{riskId}/mitigations` |
| GET | `/api/v1/risks/{riskId}/mitigations` |
| PATCH | `/api/v1/mitigations/{mitigationId}` |
| POST | `/api/v1/mitigations/{mitigationId}/progress` |
| POST | `/api/v1/mitigations/{mitigationId}/verify` |
| POST | `/api/v1/risks/{riskId}/link-corrective-action` |
| POST | `/api/v1/risks/{riskId}/close` |
| POST | `/api/v1/risks/{riskId}/reopen` |
| GET | `/api/v1/risks/heatmap` |

## ExportController

| Méthode | Route |
|---|---|
| GET | `/api/v1/exports/{jobId}` |

## NotificationController

| Méthode | Route |
|---|---|
| GET | `/api/v1/notifications/preferences` |
| PUT | `/api/v1/notifications/preferences` |

## ReportController

| Méthode | Route |
|---|---|
| POST | `/api/v1/reports/generate` |
| GET | `/api/v1/reports` |
| GET | `/api/v1/reports/{reportId}` |
| GET | `/api/v1/reports/{reportId}/download` |
| POST | `/api/v1/reports/{reportId}/submit` |
| POST | `/api/v1/reports/{reportId}/approve` |
| POST | `/api/v1/reports/{reportId}/reject` |
| POST | `/api/v1/reports/{reportId}/publish` |
| POST | `/api/v1/reports/{reportId}/cancel` |
| POST | `/api/v1/reports/{reportId}/shares` |
| GET | `/api/v1/reports/{reportId}/shares` |
| POST | `/api/v1/reports/{reportId}/shares/{shareId}/revoke` |
| GET | `/api/v1/reports/{reportId}/shares/audit` |

## SettingsController

| Méthode | Route |
|---|---|
| GET | `/api/v1/settings` |
| PATCH | `/api/v1/settings` |
| GET | `/api/v1/settings/risk-matrix` |
| PUT | `/api/v1/settings/risk-matrix` |

## TransversalImportController

| Méthode | Route |
|---|---|
| POST | `/api/v1/imports/projects` |
| POST | `/api/v1/imports/beneficiaries` |
| POST | `/api/v1/imports/indicators` |
| POST | `/api/v1/imports/regions` |
| POST | `/api/v1/imports/departments` |
| POST | `/api/v1/imports/communes` |
| POST | `/api/v1/imports/villages` |
| GET | `/api/v1/imports/{jobId}` |
| GET | `/api/v1/imports/{jobId}/errors` |
| POST | `/api/v1/imports/{jobId}/cancel` |
