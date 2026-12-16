// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
	/** Whether unloaded entries remain for "Load More". */
	hasMoreItems: boolean;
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

	const pageSize = queryModel?.queryModel.content.paging.pageSize ?? 0;
	const moreItemsAvailable = hasMoreItems(pageNumber, pageSize, availableItemsFullCount);

	// Changelog-aware selection
	const effectiveTargetDocRef = useSelector(
		ChangelogSelectors.selectedTarget(activityId, sourceDocRef, relationshipName, targetRole, selectedItem?.docRef)
	);

	// Link form availability (for Edit button visibility)
	const linkFormModel = useSelector(ModelSelectors.linkFormModelByName(component.linkFormModel));
	const hasLinkForm = linkFormModel !== undefined;

	// --- Event dispatchers (no business logic — handled by middlewares) ---

	// Available items are lazy-loaded — the data provider fetches them only on `onSearch`, not at init.
	const loadedCount = rawAvailableItems.length;
	const onSearch = React.useCallback(
		(text?: string) => {
			// Opening re-emits the current text. Skip it when the data holder already holds that
			// result, so the loaded pages survive a reopen; the holder is fresh after a reselect.
			if (searchText !== undefined && text === searchText && loadedCount > 0) {
				return;
			}

			dispatch(
				RelationshipEngineActions.Events.loadDropdownData({
					activityId,
					instanceId,
					searchText: text,
					pageNumber: 0
				})
			);
		},
		[activityId, instanceId, searchText, loadedCount, dispatch]
	);

	// Guarded so a click while the previous page is still in flight cannot skip a page.
	const onLoadMore = React.useCallback(() => {
		if (moreItemsAvailable && !isLoading) {
			dispatch(
				RelationshipEngineActions.Events.loadDropdownData({
					activityId,
					instanceId,
					searchText,
					pageNumber: (pageNumber ?? 0) + 1
				})
			);
		}
	}, [activityId, instanceId, searchText, pageNumber, moreItemsAvailable, isLoading, dispatch]);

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
		hasMoreItems: moreItemsAvailable,
		onSearch,
		onLoadMore,
		onSelect,
		onAddDocument,
		hasLinkForm,
		onEditLinkDocument
	};
}

/**
 * Whether unloaded entries remain after the given page, derived from the page size declared by the
 * available-items query model and the total count reported by the server.
 *
 * @param pageNumber - zero-based number of the page loaded last
 * @param pageSize - entries per page
 * @param availableItemsFullCount - total number of entries
 * @internal
 */
export function hasMoreItems(pageNumber: number, pageSize: number, availableItemsFullCount: number): boolean {
	return pageSize > 0 && (pageNumber + 1) * pageSize < availableItemsFullCount;
}
