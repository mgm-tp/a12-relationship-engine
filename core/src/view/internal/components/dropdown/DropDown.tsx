// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React, { useContext } from "react";
import { useSelector } from "react-redux";

import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import { Link, addPrefix, type DropDownItem as WidgetDropDownItem } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { RelationshipEngineEvents } from "../../../../models/index.js";
import { ChangelogSelectors, serializeInstanceId, RelationshipEngineDataHolder } from "../../../../store/index.js";
import { useRelationshipEngineContext } from "../../context/RelationshipEngineContext.js";
import { RESOURCE_KEYS, createLocalizable } from "../../languages/index.js";
import { useEffectiveReadonly } from "../shared/useEffectiveReadonly.js";
import { useSourceDocRefForDescriptor } from "../shared/useSourceDocRefForDescriptor.js";

import { toAutocompleteItem, buildAutocompleteCandidates } from "./autocompleteItem.js";
import { useMinSearchableTokenSize } from "./minSearchableTokenSize.js";
import { type DropDownItem, useDropDownSelectionData } from "./useDropDownSelectionData.js";
import { useResolveDropdownLabel } from "./useResolveDropdownLabel.js";

/**
 * @experimental
 */
export namespace DropDownNG {
	/** @experimental */
	export interface Props {
		/** The Relationship UI Model configuring this dropdown's data source and labelling. */
		uiModel: RelationshipUiModel;
		/** The activity this dropdown is rendered within. */
		activityId: string;
		disabled?: boolean;
		readonly?: boolean;
		/** HTML id for the validation bar's jump link; already prefixed with `uiIdPrefix`. @experimental */
		uiId?: string;
	}
}

/**
 * @experimental
 */
export function DropDownNG(props: DropDownNG.Props): React.JSX.Element | null {
	const { activityId, uiModel, disabled, uiId } = props;
	const { content } = uiModel;
	const component = content.component;

	const dropdownDescriptor = React.useMemo(
		() =>
			RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor(
				serializeInstanceId(uiModel.header.id, uiModel.content.component.componentType)
			),
		[uiModel]
	);
	const sourceDocRef = useSourceDocRefForDescriptor(activityId, dropdownDescriptor);

	const label = useResolveDropdownLabel(uiModel);
	const { localizer } = useContext(LocalizerContext);
	const Autocomplete = useRelationshipEngineContext((ctx) => ctx.widgetMap.Autocomplete);
	const Button = useRelationshipEngineContext((ctx) => ctx.componentMap.Button);
	const minSearchableTokenSize = useMinSearchableTokenSize();

	const {
		availableItems,
		selectedItem,
		availableItemsFullCount,
		isLoading,
		hasMoreItems,
		onSearch,
		onLoadMore,
		onSelect,
		onAddDocument,
		hasLinkForm,
		onEditLinkDocument
	} = useDropDownSelectionData({ activityId, uiModel, sourceDocRef });

	const lifecycle = useSelector(
		ChangelogSelectors.lifecycleStatesByDoc(activityId, sourceDocRef, content.relationshipName, content.targetRole)
	);
	const isInherited = selectedItem?.docRef !== undefined && lifecycle.inherited.includes(selectedItem.docRef);
	const effectiveReadonly = useEffectiveReadonly(activityId, props.readonly);
	const readonly = effectiveReadonly || isInherited;

	const selectedDropDownItem = React.useMemo((): WidgetDropDownItem | undefined => {
		if (!selectedItem) {
			return undefined;
		}

		return toAutocompleteItem(selectedItem, true);
	}, [selectedItem]);

	const handleValueChange = React.useCallback(
		(dropDownItem: WidgetDropDownItem) => {
			if (dropDownItem.id === "" && dropDownItem.label === "") {
				onSelect(undefined);
			} else if (dropDownItem.value) {
				const item: DropDownItem = {
					label: dropDownItem.label,
					docRef: dropDownItem.value
				};
				onSelect(item);
			}
		},
		[onSelect]
	);

	const [currentSearchText, setCurrentSearchText] = React.useState<string>("");
	const belowMinSearchLength = React.useMemo(() => {
		return (
			minSearchableTokenSize !== undefined &&
			currentSearchText.length > 0 &&
			currentSearchText.length < minSearchableTokenSize
		);
	}, [currentSearchText, minSearchableTokenSize]);

	const itemsResyncNonce = useItemsResyncNonce(selectedItem, isLoading);
	const autocompleteItems = React.useMemo(
		() => (belowMinSearchLength ? [] : buildAutocompleteCandidates(availableItems, selectedDropDownItem)),
		// eslint-disable-next-line react-hooks/exhaustive-deps -- itemsResyncNonce intentionally forces a fresh array reference
		[availableItems, belowMinSearchLength, selectedDropDownItem, itemsResyncNonce]
	);

	const handleSearch = React.useCallback(
		(text?: string) => {
			if (text === "") {
				onSearch(text);
			} else if (minSearchableTokenSize === undefined || (text?.length && text.length >= minSearchableTokenSize)) {
				onSearch(text);
			}

			setCurrentSearchText(text ?? "");
		},
		[onSearch, minSearchableTokenSize]
	);

	const hintTemplate = React.useMemo(() => {
		if (belowMinSearchLength) {
			return localizer(
				createLocalizable(RESOURCE_KEYS.relationshipengine.dropdown["min-search-length"], {
					count: { type: "plain", value: String(minSearchableTokenSize) }
				})
			);
		}

		return localizer(
			createLocalizable(RESOURCE_KEYS.relationshipengine.dropdown["result-count"], {
				resultCount: { type: "plain", value: "{count}" },
				totalCount: { type: "plain", value: String(availableItemsFullCount) }
			})
		);
	}, [availableItemsFullCount, belowMinSearchLength, localizer, minSearchableTokenSize]);

	const loadingLabel = React.useMemo(
		() => localizer(createLocalizable(RESOURCE_KEYS.relationshipengine.dropdown["loading"])),
		[localizer]
	);

	const addDocButton = (component.buttons ?? []).find((b) => b.event === RelationshipEngineEvents.ADD_DOCUMENT);
	const editLinkButton = (component.buttons ?? []).find((b) => b.event === RelationshipEngineEvents.EDIT_LINK_DOCUMENT);
	const showEditLinkDocumentButton = editLinkButton !== undefined && hasLinkForm && selectedItem !== undefined;

	const { autocompleteKey, onDropdownClose } = useAutocompleteRemountOnClose();

	if (sourceDocRef === undefined) {
		return null;
	}

	return (
		<div className={addPrefix("-u-padding-b-base")} id={uiId}>
			<Autocomplete
				key={autocompleteKey}
				label={label}
				hideLabel={uiModel.content.labelHidden === true}
				value={selectedDropDownItem}
				disabled={disabled}
				readonly={readonly}
				items={autocompleteItems}
				loading={isLoading}
				loadingLabel={loadingLabel}
				hintTemplate={hintTemplate ?? ""}
				onValueChange={handleValueChange}
				onSearch={handleSearch}
				onDropdownClose={onDropdownClose}
				suffixes={
					addDocButton || showEditLinkDocumentButton ? (
						<>
							{addDocButton && (
								<Button buttonElement={addDocButton} onClick={onAddDocument} disabled={disabled || readonly} />
							)}
							{showEditLinkDocumentButton && (
								<Button buttonElement={editLinkButton} onClick={onEditLinkDocument} disabled={disabled || readonly} />
							)}
						</>
					) : undefined
				}
				dropdownFooter={hasMoreItems && !belowMinSearchLength ? <Link onClick={onLoadMore}>Load More</Link> : null}
			/>
		</div>
	);
}

/** Keeps autocomplete input synced with store selection; handles link-form cancellation resets. */
function useAutocompleteRemountOnClose() {
	const [unRemountKey, setUnMountKey] = React.useState(0);

	return {
		autocompleteKey: unRemountKey,
		onDropdownClose: () => setUnMountKey((prev) => prev + 1)
	};
}

/** Bumps a nonce to force a fresh `items` reference: the widget skips re-sync while loading, so a mid-load deselect would otherwise leave stale selection markup. */
function useItemsResyncNonce(selectedItem: DropDownItem | undefined, isLoading: boolean): number {
	const [nonce, setNonce] = React.useState(0);
	const previousSelectedItemRef = React.useRef(selectedItem);
	const previousIsLoadingRef = React.useRef(isLoading);

	React.useEffect(() => {
		const becameDeselected = previousSelectedItemRef.current !== undefined && selectedItem === undefined;
		const finishedLoading = previousIsLoadingRef.current && !isLoading;
		previousSelectedItemRef.current = selectedItem;
		previousIsLoadingRef.current = isLoading;

		if (becameDeselected || finishedLoading) {
			setNonce((prev) => prev + 1);
		}
	}, [selectedItem, isLoading]);

	return nonce;
}
