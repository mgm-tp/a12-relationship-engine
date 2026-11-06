/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import React from "react";
import { useSelector, useDispatch } from "react-redux";

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { ModelSelectors } from "../../../../store/index.js";
import { DropdownSelectors } from "../../../../store/index.js";
import { ChangelogSelectors } from "../../../../store/index.js";
import { serializeInstanceId } from "../../../../store/index.js";
import { RelationshipEngineActions } from "../../../../store/index.js";

import { resolveDropdownItemLabel } from "./resolveDropdownItemLabel.js";

/**
 * Dropdown item with a display label resolved from its loaded document via the query model's
 * field path — see `resolveDropdownItemLabel`.
 */
export interface DropDownItem {
	readonly docRef: string;
	readonly label: string;
}

export interface UseDropDownSelectionDataConfig {
	activityId: string;
	uiModel: RelationshipUiModel;
	sourceDocRef: string | undefined;
}

export interface UseDropDownSelectionDataResult {
	availableItems: ReadonlyArray<DropDownItem>;
	selectedItem: DropDownItem | undefined;
	availableItemsFullCount: number;
	isLoading: boolean;
	searchText: string | undefined;
	onSearch: (text?: string) => void;
	onLoadMore: () => void;
	onSelect: (item: DropDownItem | undefined) => void;
	/** Requests opening a child activity to add a new target document. */
	onAddDocument: () => void;
	/** Whether a link form model is available for editing link documents. */
	hasLinkForm: boolean;
	/** Opens the link form for editing the currently selected link's document. */
	onEditLinkDocument: () => void;
}

/**
 * Reads dropdown selection state and dispatches selection events.
 */
export function useDropDownSelectionData(config: UseDropDownSelectionDataConfig): UseDropDownSelectionDataResult {
	const { activityId, uiModel, sourceDocRef } = config;
	const { component, relationshipName, targetRole } = uiModel.content;
	const { availableItemsQueryModel } = component;

	const dispatch = useDispatch();

	// Write-path address only (event dispatchers below) — reads now go by (sourceDocRef, relationshipName, targetRole).
	const instanceId = React.useMemo(
		() => serializeInstanceId(uiModel.header.id, "DropDownSelection"),
		[uiModel.header.id]
	);

	const queryModelName = availableItemsQueryModel ?? "";
	const queryModel = useSelector(ModelSelectors.queryModel(queryModelName));
	const elementRef = component.elementRef;
	const fieldPath = React.useMemo(
		() =>
			elementRef && queryModel
				? ModelSelectors.resolveFieldPathByElementRef(queryModel.documentModel, elementRef)
				: undefined,
		[elementRef, queryModel]
	);

	// Read dropdown state from the Redux store via narrower selectors, then resolve display labels
	const rawAvailableItems = useSelector(
		DropdownSelectors.availableItems(activityId, sourceDocRef, relationshipName, targetRole)
	);
	const rawSelectedItem = useSelector(
		DropdownSelectors.selectedItem(activityId, sourceDocRef, relationshipName, targetRole)
	);

	const withLabel = React.useCallback(
		(item: DropdownSelectors.DropDownItem, documentModel: DocumentModel | undefined): DropDownItem => ({
			docRef: item.docRef,
			label: resolveDropdownItemLabel(item.document, fieldPath, documentModel)
		}),
		[fieldPath]
	);

	const availableItems = React.useMemo(
		() => rawAvailableItems.map((item) => withLabel(item, undefined)),
		[rawAvailableItems, withLabel]
	);
	// Only the selected item's label consults the document model (legacy `availableItemsReselect` parity —
	// the sole path that can resolve a repeatable-group field).
	const selectedItem = React.useMemo(
		() => (rawSelectedItem ? withLabel(rawSelectedItem, queryModel?.documentModel) : undefined),
		[rawSelectedItem, withLabel, queryModel]
	);
	const { availableItemsFullCount, isLoading, searchText, pageNumber } = useSelector(
		DropdownSelectors.meta(activityId, sourceDocRef, relationshipName, targetRole)
	);

	// Changelog-aware selection
	const effectiveTargetDocRef = useSelector(
		ChangelogSelectors.selectedTarget(activityId, sourceDocRef, relationshipName, targetRole, selectedItem?.docRef)
	);

	// Link form availability (for Edit button visibility)
	const linkFormModel = useSelector(ModelSelectors.linkFormModelByName(component.linkFormModel));
	const hasLinkForm = linkFormModel !== undefined;

	// --- Event dispatchers (no business logic — handled by middlewares) ---

	// Available items are lazy-loaded — the data provider fetches them only on `onSearch`, not at init.

	const onSearch = React.useCallback(
		(text?: string) => {
			dispatch(
				RelationshipEngineActions.Events.loadDropdownData({
					activityId,
					instanceId,
					searchText: text,
					pageNumber: 0
				})
			);
		},
		[activityId, instanceId, dispatch]
	);

	const onLoadMore = React.useCallback(() => {
		dispatch(
			RelationshipEngineActions.Events.loadDropdownData({
				activityId,
				instanceId,
				searchText,
				pageNumber: (pageNumber ?? 0) + 1
			})
		);
	}, [activityId, instanceId, searchText, pageNumber, dispatch]);

	const onSelect = React.useCallback(
		(item: DropDownItem | undefined) => {
			dispatch(
				RelationshipEngineActions.Events.dropdownItemSelected({
					activityId,
					instanceId,
					selectedDocRef: item?.docRef
				})
			);
		},
		[activityId, instanceId, dispatch]
	);

	const onAddDocument = React.useCallback(() => {
		dispatch(
			RelationshipEngineActions.Events.addDocumentRequested({
				activityId,
				instanceId
			})
		);
	}, [activityId, instanceId, dispatch]);

	const onEditLinkDocument = React.useCallback(() => {
		if (!effectiveTargetDocRef) {
			return;
		}

		dispatch(
			RelationshipEngineActions.Events.editLinkDocumentRequested({
				activityId,
				instanceId,
				targetDocRef: effectiveTargetDocRef
			})
		);
	}, [activityId, instanceId, effectiveTargetDocRef, dispatch]);

	return {
		availableItems,
		selectedItem,
		availableItemsFullCount,
		isLoading,
		searchText,
		onSearch,
		onLoadMore,
		onSelect,
		onAddDocument,
		hasLinkForm,
		onEditLinkDocument
	};
}
