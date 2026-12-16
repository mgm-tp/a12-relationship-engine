// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { LocalizedModelText } from "@com.mgmtp.a12.utils/utils-localization";

import { isValidLocalizedModelText } from "../model-accessors/localization-helpers.js";
import type { ComponentKind, PageSizeMigration, OverviewLabelMigration, OverviewLabelCloneTarget } from "../types.js";

import { narrowComponentProps } from "./component-props.js";

/** The resolved model ids the Phase-1 migration collectors need. */
export interface ResolvedOverviewIds {
	readonly availableItemsOverviewModel?: string;
	readonly selectedItemsOverviewModel?: string;
	readonly linkFormModel?: string;
	readonly editAvailableItemsOverviewModel?: string;
	readonly editSelectedItemsOverviewModel?: string;
}

/**
 * Labels extracted from the legacy component props for the edit dialog UI.
 */
export interface EditDialogLabels {
	/** Label for the edit dialog title. */
	readonly editDialogTitle?: LocalizedModelText;
	/** Label for the edit dialog cancel button. */
	readonly editDialogCancelButtonLabel?: LocalizedModelText;
	/** Label for the edit dialog close button. */
	readonly editDialogCloseButtonLabel?: LocalizedModelText;
}

/**
 * Collects page size migrations from a classified component.
 *
 * | Component Type    | Page Size Source | Target Model               |
 * |-------------------|------------------|----------------------------|
 * | `DropDownSelection` | candidatePageSize | candidate model           |
 * | `DualPaneSelection` | candidatePageSize | candidate model           |
 * | `TableList`         | linkPageSize      | link model                |
 *
 * @param kind - The classified component kind.
 * @returns Array of page size migrations (empty if no page size is set).
 */
export function collectPageSizes(kind: ComponentKind, overview: ResolvedOverviewIds): readonly PageSizeMigration[] {
	const result: PageSizeMigration[] = [];

	switch (kind.kind) {
		case "DropDownSelection":
		case "DualPaneSelection": {
			const pageSize = kind.candidatePageSize;

			if (pageSize !== undefined) {
				const overviewModelId = overview.availableItemsOverviewModel;

				if (overviewModelId !== undefined) {
					result.push({ overviewModelId, pageSize });
				}
			}

			break;
		}

		case "TableList": {
			const pageSize = kind.linkPageSize;

			if (pageSize !== undefined) {
				const overviewModelId = overview.selectedItemsOverviewModel;

				if (overviewModelId !== undefined) {
					result.push({ overviewModelId, pageSize });
				}
			}

			break;
		}
	}

	return result;
}

/**
 * Collects overview label migrations from the legacy component props.
 *
 * Extracts and validates `availableItemsTable.label` and `selectedItemsTable.label`
 * directly from the component props, then associates each with the appropriate
 * overview model reference (candidate or link).
 *
 * @param kind - The classified component kind.
 * @returns Array of overview label migrations (empty if no table labels are set).
 */
export function collectOverviewLabelMigrations(
	kind: ComponentKind,
	overview: ResolvedOverviewIds
): readonly OverviewLabelMigration[] {
	const props = narrowComponentProps(kind.component.props);

	const result: OverviewLabelMigration[] = [];

	const availableItemsLabel = isValidLocalizedModelText(props.availableItemsTable?.label)
		? props.availableItemsTable.label
		: undefined;

	if (availableItemsLabel !== undefined) {
		const overviewModelId = overview.availableItemsOverviewModel;

		if (overviewModelId !== undefined) {
			result.push({
				overviewModelId,
				labels: availableItemsLabel,
				source: "pane-label",
				cloneTargets: new Set<OverviewLabelCloneTarget>(["base", "RelName"])
			});
		}
	}

	const selectedItemsLabel = isValidLocalizedModelText(props.selectedItemsTable?.label)
		? props.selectedItemsTable.label
		: undefined;

	if (selectedItemsLabel !== undefined && kind.kind === "DualPaneSelection") {
		const overviewModelId = overview.selectedItemsOverviewModel;

		if (overviewModelId !== undefined) {
			result.push({
				overviewModelId,
				labels: selectedItemsLabel,
				source: "pane-label",
				cloneTargets: new Set<OverviewLabelCloneTarget>(["base", "edit"])
			});
		}
	}

	if (kind.kind === "TableList" && kind.dualPaneComponent?.props !== undefined) {
		const editDualPaneProps = narrowComponentProps(kind.dualPaneComponent.props);

		const editAvailableItemsLabel = isValidLocalizedModelText(editDualPaneProps.availableItemsTable?.label)
			? editDualPaneProps.availableItemsTable.label
			: undefined;

		if (editAvailableItemsLabel !== undefined) {
			const overviewModelId = overview.editAvailableItemsOverviewModel;

			if (overviewModelId !== undefined) {
				result.push({
					overviewModelId,
					labels: editAvailableItemsLabel,
					source: "nested-edit-pane-label",
					cloneTargets: new Set(["edit-available"])
				});
			}
		}

		const editSelectedItemsLabel = isValidLocalizedModelText(editDualPaneProps.selectedItemsTable?.label)
			? editDualPaneProps.selectedItemsTable.label
			: undefined;

		if (editSelectedItemsLabel !== undefined) {
			const overviewModelId = overview.editSelectedItemsOverviewModel;

			if (overviewModelId !== undefined) {
				result.push({
					overviewModelId,
					labels: editSelectedItemsLabel,
					source: "nested-edit-pane-label",
					cloneTargets: new Set(["edit"])
				});
			}
		}
	}

	return result;
}

/**
 * Collects edit dialog labels from the legacy component props.
 *
 * Extracts `editDialogTitle`, `editDialogCancelButtonLabel`, and
 * `editDialogCloseButtonLabel` from the component's props after validating
 * localized label shapes.
 *
 * @param kind - The classified component kind.
 * @returns An object with any found edit dialog labels.
 */
export function collectEditDialogLabels(kind: ComponentKind): EditDialogLabels {
	const props = narrowComponentProps(kind.component.props);

	const editDialogTitle = isValidLocalizedModelText(props.editDialogTitle?.label)
		? props.editDialogTitle.label
		: undefined;
	const editDialogCancelButtonLabel = isValidLocalizedModelText(props.editDialogCancelButtonLabel?.label)
		? props.editDialogCancelButtonLabel.label
		: undefined;
	const editDialogCloseButtonLabel = isValidLocalizedModelText(props.editDialogCloseButtonLabel?.label)
		? props.editDialogCloseButtonLabel.label
		: undefined;

	return {
		...(editDialogTitle !== undefined ? { editDialogTitle } : {}),
		...(editDialogCancelButtonLabel !== undefined ? { editDialogCancelButtonLabel } : {}),
		...(editDialogCloseButtonLabel !== undefined ? { editDialogCloseButtonLabel } : {})
	};
}
