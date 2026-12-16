// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { BindingModel, ModificationConfiguration } from "../../../binding/binding-model.js";
import type { RelationshipUiModel } from "../../relationship-ui-model.js";
import { EventName, RUM_VERSION } from "../constants.js";
import type {
	BindingResult,
	ExtractionLogger,
	PipelineContext,
	RowActionMigration,
	RowActivationMigration
} from "../types.js";

import { BindingConversionError } from "./binding-conversion-error.js";
import { buildButtonsForComponent } from "./button-builder.js";
import { classifyComponent } from "./component-classifier.js";
import { convertComponents } from "./component-converter.js";
import type { ResolvedOverviewIds } from "./migration-collectors.js";
import { collectPageSizes, collectOverviewLabelMigrations } from "./migration-collectors.js";

/**
 * Resolves the binding display name via the fallback chain:
 * `binding.details.name` → `binding.details.relationshipName` → `"default-name"`.
 */
function resolveBindingName(bindingName: string, relationshipName: string): string {
	if (bindingName.length > 0) {
		return bindingName;
	}

	if (relationshipName.length > 0) {
		return relationshipName;
	}

	return "default-name";
}

/**
 * Normalizes a binding name for use in model IDs:
 * replaces spaces and underscores with hyphens.
 */
function normalizeBindingName(name: string): string {
	return name.replace(/[\s_]+/g, "-");
}

/**
 * Treats the `""` default from `buildEditConfiguration` as absent, not just `undefined`.
 */
function nonEmptyOverviewModelId(value: string | undefined): string | undefined {
	return value !== undefined && value.length > 0 ? value : undefined;
}

/**
 * Generates the model ID for the relationship UI model.
 *
 * Pattern: `{formModelId}-binding-{normalizedName}_RuM`
 */
function generateBindingModelId(formModelId: string, normalizedName: string): string {
	return `${formModelId}-binding-${normalizedName}_RuM`;
}

/**
 * Adds a single row-action migration entry to the given array.
 */
function addRowActionMigration(
	migrations: Array<RowActionMigration>,
	overviewModelId: string,
	actionType: string,
	icon: string,
	options?: { destructive?: boolean }
): void {
	migrations.push({
		overviewModelId,
		actionType,
		icon,
		destructive: options?.destructive
	});
}

/**
 * Builds target-compatible activity configuration for the RuM content.
 */
function buildModificationConfiguration(
	legacyConfig: ModificationConfiguration | undefined
): RelationshipUiModel.ModificationConfiguration | undefined {
	if (legacyConfig === undefined) {
		return undefined;
	}

	const modificationConfiguration: RelationshipUiModel.ModificationConfiguration = {
		...(legacyConfig.extendParentActivityDescriptor === true ? { extendParentActivityDescriptor: true as const } : {}),
		...(legacyConfig.activityDescriptor !== undefined ? { activityDescriptor: legacyConfig.activityDescriptor } : {})
	};

	return Object.keys(modificationConfiguration).length > 0 ? modificationConfiguration : undefined;
}

/** Logs a diagnostic when a DualPaneSelection/TableList binding has no resolvable selected-items overview target. */
function logMissingSelectedItemsOverview(
	kind: "DualPaneSelection" | "TableList" | "DropDownSelection",
	overview: ResolvedOverviewIds,
	bindingName: string,
	relationshipName: string,
	logger: ExtractionLogger
): void {
	if (kind !== "DualPaneSelection" && kind !== "TableList") {
		return;
	}

	// No candidate-side equivalent: resolveComponentModels accepts any use:"candidate" entry untyped, so an absent availableItemsOverviewModel is by design rather than a mis-tag.
	if (overview.selectedItemsOverviewModel === undefined && overview.editSelectedItemsOverviewModel === undefined) {
		logger.error(
			`Binding "${bindingName}" (relationship "${relationshipName}"): no overview-typed ` +
				`"use:link" reference was found, so selected-items migrations will be skipped.`
		);
	}
}

/**
 * Builds row-action migrations for a converted component.
 */
function collectRowActionMigrations(
	kind: "DualPaneSelection" | "TableList" | "DropDownSelection",
	overview: ResolvedOverviewIds
): RowActionMigration[] {
	const migrations: Array<RowActionMigration> = [];
	const hasEditForm = overview.linkFormModel !== undefined;
	const linkOverviewModelId = overview.selectedItemsOverviewModel;

	if (kind === "TableList") {
		const editSelectedOverviewModelId = overview.editSelectedItemsOverviewModel;

		if (editSelectedOverviewModelId !== undefined) {
			addRowActionMigration(migrations, editSelectedOverviewModelId, EventName.DeleteLink, "remove_circle", {
				destructive: true
			});
			addRowActionMigration(migrations, editSelectedOverviewModelId, EventName.RestoreLink, "add_circle");

			if (hasEditForm) {
				addRowActionMigration(migrations, editSelectedOverviewModelId, EventName.EditLinkDocument, "edit");
			}
		}
	}

	// Fact 9: Plain DualPaneSelection receives selected-pane default row actions.
	// DropDownSelection must NOT inherit selected-pane row-action defaults.
	if (kind === "DualPaneSelection" && linkOverviewModelId !== undefined) {
		addRowActionMigration(migrations, linkOverviewModelId, EventName.DeleteLink, "remove_circle", {
			destructive: true
		});
		addRowActionMigration(migrations, linkOverviewModelId, EventName.RestoreLink, "add_circle");

		if (hasEditForm) {
			addRowActionMigration(migrations, linkOverviewModelId, EventName.EditLinkDocument, "edit");
		}
	}

	const candidateOverviewModelId =
		kind === "TableList"
			? (overview.editAvailableItemsOverviewModel ?? overview.availableItemsOverviewModel)
			: overview.availableItemsOverviewModel;

	if (candidateOverviewModelId !== undefined) {
		addRowActionMigration(migrations, candidateOverviewModelId, EventName.AddLink, "add");
	}

	return migrations;
}

/**
 * Builds row-activation migrations for a converted component.
 */
function collectRowActivationMigrations(
	kind: "DualPaneSelection" | "TableList" | "DropDownSelection",
	overview: ResolvedOverviewIds
): RowActivationMigration[] {
	const linkOverviewModelId = overview.selectedItemsOverviewModel;

	if (kind === "DropDownSelection") {
		return [];
	}

	if (kind === "DualPaneSelection") {
		return [
			...(overview.availableItemsOverviewModel !== undefined
				? [
						{
							overviewModelId: overview.availableItemsOverviewModel,
							activation: { type: "event", event: EventName.AddLink } as const
						}
					]
				: []),
			...(linkOverviewModelId !== undefined
				? [
						{
							overviewModelId: linkOverviewModelId,
							activation: { type: "event", event: EventName.DeleteLink } as const
						}
					]
				: [])
		];
	}

	return [
		...(overview.selectedItemsOverviewModel !== undefined
			? [{ overviewModelId: overview.selectedItemsOverviewModel, activation: { type: "non_interactive" } as const }]
			: []),
		...(overview.editAvailableItemsOverviewModel !== undefined
			? [
					{
						overviewModelId: overview.editAvailableItemsOverviewModel,
						activation: { type: "event", event: EventName.AddLink } as const
					}
				]
			: []),
		...(overview.editSelectedItemsOverviewModel !== undefined
			? [
					{
						overviewModelId: overview.editSelectedItemsOverviewModel,
						activation: { type: "event", event: EventName.DeleteLink } as const
					}
				]
			: [])
	];
}

/**
 * Converts a single legacy `BindingModel` into a structured `BindingResult`.
 *
 * Orchestrates the full conversion pipeline for one binding:
 * 1. Resolve and normalize binding name
 * 2. Classify legacy components
 * 3. Convert to new-format component structure
 * 4. Build button elements
 * 5. Collect scalar migrations
 * 6. Construct the Relationship UI model with header and content
 * 7. Wrap failures in BindingConversionError with the original cause
 *
 * @param binding - The legacy binding model to convert.
 * @param context - Pipeline context with form model and resolution helpers.
 * @returns A `BindingResult` with the extracted data.
 */
export function convertLegacyBinding(binding: BindingModel, context: PipelineContext): BindingResult {
	try {
		const formModelId = context.formModelId;
		const rolesAnnotations = context.rolesAnnotations;
		const elementId = binding.elementId;

		// Step 1: Resolve binding name
		const bindingName = resolveBindingName(binding.details.name, binding.details.relationshipName);
		const normalizedName = normalizeBindingName(bindingName);

		// Step 2: Classify components
		const kind = classifyComponent(binding.details.components);

		// Step 3: Convert to new-format component structure
		const convertedComponent = convertComponents(kind, context);

		// Step 4: Build buttons and attach to component
		const buttons = buildButtonsForComponent(
			kind,
			binding.details.modificationConfiguration,
			convertedComponent.linkFormModel
		);

		const component = buttons.length > 0 ? { ...convertedComponent, buttons } : convertedComponent;
		const modificationConfiguration = buildModificationConfiguration(binding.details.modificationConfiguration);

		const overview: ResolvedOverviewIds = {
			availableItemsOverviewModel: component.availableItemsOverviewModel,
			selectedItemsOverviewModel: component.selectedItemsOverviewModel,
			linkFormModel: component.linkFormModel,
			editAvailableItemsOverviewModel: nonEmptyOverviewModelId(
				component.editConfiguration?.availableItemsOverviewModel
			),
			editSelectedItemsOverviewModel: nonEmptyOverviewModelId(component.editConfiguration?.selectedItemsOverviewModel)
		};

		logMissingSelectedItemsOverview(kind.kind, overview, bindingName, binding.details.relationshipName, context.logger);

		// Step 5: Collect scalar migrations
		const pageSizeMigrations = [...collectPageSizes(kind, overview)];
		const rowActionMigrations = collectRowActionMigrations(kind.kind, overview);
		const rowActivationMigrations = collectRowActivationMigrations(kind.kind, overview);
		const overviewLabelMigrations = [...collectOverviewLabelMigrations(kind, overview)];

		// Step 6: Build model references from component
		const modelReferences: Array<{
			reference: string;
			modelType: string;
			purpose: string;
		}> = [];

		if (component.availableItemsOverviewModel !== undefined) {
			modelReferences.push({
				reference: component.availableItemsOverviewModel,
				modelType: "overview",
				purpose: "overview"
			});
		}

		if (component.selectedItemsOverviewModel !== undefined) {
			modelReferences.push({
				reference: component.selectedItemsOverviewModel,
				modelType: "overview",
				purpose: "overview"
			});
		}

		if (component.linkFormModel !== undefined) {
			modelReferences.push({
				reference: component.linkFormModel,
				modelType: "form",
				purpose: "link"
			});
		}

		// Deduplicate internal duplicates within the RuM's own references
		const uniqueRefs = modelReferences.filter(
			(ref, index, self) =>
				self.findIndex((r) => r.reference === ref.reference && r.modelType === ref.modelType) === index
		);

		// Step 7: Generate model ID
		const modelId = generateBindingModelId(formModelId, normalizedName);

		// Step 8: Construct the full Relationship UI model
		const ruModel: RelationshipUiModel = {
			header: {
				id: modelId,
				modelType: "relationship-ui",
				modelVersion: RUM_VERSION,
				modelReferences: uniqueRefs,
				annotations: [...rolesAnnotations]
			},
			content: {
				relationshipName: binding.details.relationshipName,
				targetRole: binding.details.targetRole,
				component,
				...(modificationConfiguration !== undefined ? { modificationConfiguration } : {})
			}
		};

		return {
			ruModel,
			bindingName,
			elementId,
			pageSizeMigrations,
			rowActionMigrations,
			rowActivationMigrations,
			overviewLabelMigrations
		};
	} catch (error) {
		throw new BindingConversionError(context.formModelId, binding.elementId, binding.details?.relationshipName, {
			cause: error
		});
	}
}
