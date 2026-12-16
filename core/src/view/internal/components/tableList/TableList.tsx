// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { useDispatch, useSelector } from "react-redux";

import { DefaultComponentMap as OEDefaultComponentMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { OverviewEngineActions, Events as OverviewEvents } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { JSONDocument, OverviewModel, OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowStyles } from "@com.mgmtp.a12.widgets/widgets-core";
import type { ContentBoxProps } from "@com.mgmtp.a12.widgets/widgets-core";
import { ContentBox, ButtonGroup, ProgressIndicator } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { RelationshipEngineEvents } from "../../../../models/index.js";
import { ModelSelectors } from "../../../../store/index.js";
import { ChangelogSelectors } from "../../../../store/index.js";
import { serializeInstanceId } from "../../../../store/index.js";
import { DataHolderSelectors, RelationshipEngineDataHolder } from "../../../../store/index.js";
// eslint-disable-next-line no-restricted-imports
import { RelationshipEngineComponentContextProvider } from "../../../internal/context/ComponentContext.js";
// eslint-disable-next-line no-restricted-imports
import { useRelationshipEngineContext } from "../../../internal/context/RelationshipEngineContext.js";
import { normalizeCssLength } from "../cssLength.js";
import type { DualPaneNG } from "../dualPane/DualPane.js";
import { RelationshipViewLabel } from "../shared/RelationshipViewLabel.js";
import { useEffectiveReadonly } from "../shared/useEffectiveReadonly.js";
import { useResolveRelationshipLabel } from "../shared/useResolveRelationshipLabel.js";
import { useRowActionStyling } from "../shared/useRowActionStyling.js";
import { useRowStyling } from "../shared/useRowStyling.js";
import { useSelectedItemsRowActionStyling } from "../shared/useSelectedItemsRowActionStyling.js";
import { useSelectedItemsRowStyling } from "../shared/useSelectedItemsRowStyling.js";
import { useSourceDocRefForDescriptor } from "../shared/useSourceDocRefForDescriptor.js";

/**
 * @experimental
 * Namespace for TableListNG component props.
 */
export namespace TableListNG {
	/** @experimental */
	export interface Props {
		uiModel: RelationshipUiModel;
		activityId: string;
		readonly?: boolean;
		/**
		 * HTML id for the validation bar's jump link; already prefixed with `uiIdPrefix`.
		 * @experimental
		 */
		uiId?: string;
		/** Row styling callback; always receives `pane: "selectedItems"` context. */
		rowStyling?: (params: { row: JSONDocument; rowIndex: number } & DualPaneNG.PaneContext) => RowStyles;
		/** Row action styling callback; always receives `pane: "selectedItems"` context. */
		rowActionStyling?: (
			params: { row: JSONDocument; button: OverviewModel.Button } & DualPaneNG.PaneContext
		) => OverviewEngineApi.RowActionStyling.IndividualRowActionState | undefined;
	}
}

/**
 * @experimental
 * Displays the selected items of a relationship as a table, with optional add/edit buttons.
 */
export function TableListNG(props: TableListNG.Props) {
	const { activityId, uiModel, rowStyling, rowActionStyling, readonly, uiId } = props;
	const effectiveReadonly = useEffectiveReadonly(activityId, readonly);
	const { content } = uiModel;
	const component = content.component;
	const label = useResolveRelationshipLabel(uiModel);
	const dispatch = useDispatch();
	const instanceId = React.useMemo(
		() => serializeInstanceId(uiModel.header.id, component.componentType),
		[component.componentType, uiModel.header.id]
	);

	const selectedItemsDataHolderDescriptor = React.useMemo(() => {
		return {
			type: "selected",
			feature: "relationship",
			instanceId
		} satisfies RelationshipEngineDataHolder.SelectedItemsDataHolder["descriptor"];
	}, [instanceId]);

	const selectedItemsDataHolderLoadingStateSelector = React.useCallback(
		(state: object) => {
			return DataHolderSelectors.byDescriptor(
				activityId,
				selectedItemsDataHolderDescriptor,
				RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance
			)(state)?.loadingState;
		},
		[activityId, selectedItemsDataHolderDescriptor]
	);
	const selectedItemsDataHolderLoadingState = useSelector(selectedItemsDataHolderLoadingStateSelector);

	const Button = useRelationshipEngineContext((ctx) => ctx.componentMap.Button);
	const OverviewEngine = useRelationshipEngineContext((ctx) => ctx.componentMap.OverviewEngine);
	const widgetMap = useRelationshipEngineContext((ctx) => ctx.widgetMap);

	// Extract OE-relevant widgets from RE WidgetMap (strip RE-specific entries)
	const oeWidgetMap = React.useMemo(() => {
		const { Autocomplete: _autocomplete, ...oeWidgets } = widgetMap;

		return { ...oeWidgets, ContentBox: CustomContentBox };
	}, [widgetMap]);

	const excludeMode = useSelector(ModelSelectors.isExcludeMode(activityId, content.relationshipName));

	const selectedSourceDocRef = useSourceDocRefForDescriptor(activityId, selectedItemsDataHolderDescriptor);

	const selectedItemsLifecycle = useSelector(
		excludeMode
			? ChangelogSelectors.lifecycleStatesByLink(
					activityId,
					selectedSourceDocRef,
					content.relationshipName,
					content.targetRole
				)
			: ChangelogSelectors.lifecycleStatesByDoc(
					activityId,
					selectedSourceDocRef,
					content.relationshipName,
					content.targetRole
				)
	);

	const internalSelectedItemsRowActionStyling = useSelectedItemsRowActionStyling(selectedItemsLifecycle, excludeMode);
	const internalRowStyling = useSelectedItemsRowStyling(activityId, selectedItemsLifecycle, excludeMode);
	const selectedItemsRowStyling = useRowStyling(internalRowStyling, rowStyling, "selectedItems", effectiveReadonly);
	const selectedItemsRowActionStyling = useRowActionStyling(
		internalSelectedItemsRowActionStyling,
		rowActionStyling,
		"selectedItems",
		effectiveReadonly
	);

	// Cherry-pick add/edit buttons from the UI model
	const buttons = component.buttons ?? [];
	const editButton = buttons.find((b) => b.event === RelationshipEngineEvents.OPEN_EDIT_MODAL);
	const addButton = buttons.find((b) => b.event === RelationshipEngineEvents.ADD_DOCUMENT);

	const handleEditClick = React.useCallback(() => {
		dispatch(
			OverviewEngineActions.event({
				activityId,
				dataHolderDescriptor: selectedItemsDataHolderDescriptor,
				engineAction: OverviewEvents.onEventButtonClicked({ event: RelationshipEngineEvents.OPEN_EDIT_MODAL })
			})
		);
	}, [dispatch, activityId, selectedItemsDataHolderDescriptor]);

	const handleAddClick = React.useCallback(() => {
		dispatch(
			OverviewEngineActions.event({
				activityId,
				dataHolderDescriptor: selectedItemsDataHolderDescriptor,
				engineAction: OverviewEvents.onEventButtonClicked({ event: RelationshipEngineEvents.ADD_DOCUMENT })
			})
		);
	}, [dispatch, activityId, selectedItemsDataHolderDescriptor]);

	return (
		<RelationshipEngineComponentContextProvider
			activityId={activityId}
			uiModel={uiModel}
			dataHolderDescriptor={selectedItemsDataHolderDescriptor}
			instanceId={instanceId}
			sourceDocRef={selectedSourceDocRef}>
			<RelationshipViewLabel label={label} hidden={uiModel.content.labelHidden === true} />
			<div
				id={uiId}
				data-role="relationship-engine-table-list"
				className={"-u-flex -u-flex-col"}
				style={{ height: component.height !== undefined ? normalizeCssLength(component.height) : "auto" }}>
				<OverviewEngine
					embedded
					name={`link_${instanceId}`}
					activityId={activityId}
					dataHolderDescriptor={selectedItemsDataHolderDescriptor}
					overviewModelName={component.selectedItemsOverviewModel}
					paneType="tableList"
					uiModel={uiModel}
					componentMap={OEDefaultComponentMap}
					widgetMap={oeWidgetMap}
					rowActionStyling={selectedItemsRowActionStyling}
					rowStyling={selectedItemsRowStyling}
				/>
				{(editButton || addButton) && (
					<ButtonGroup alignment="right" className={"-u-margin-t-sm"}>
						{editButton && <Button buttonElement={editButton} onClick={handleEditClick} disabled={effectiveReadonly} />}
						{addButton && <Button buttonElement={addButton} onClick={handleAddClick} disabled={effectiveReadonly} />}
					</ButtonGroup>
				)}
				{selectedItemsDataHolderLoadingState === "loading" && <ProgressIndicator />}
			</div>
		</RelationshipEngineComponentContextProvider>
	);
}

const CustomContentBox = (props: ContentBoxProps) => {
	return <ContentBox {...props} className="-u-padding-0" />;
};
