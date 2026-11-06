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
import { useDispatch, useSelector } from "react-redux";

import { DefaultComponentMap as OEDefaultComponentMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { OverviewEngineActions, Events as OverviewEvents } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type {
	TableBody,
	JSONDocument,
	OverviewModel,
	OverviewEngineApi
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowStyles } from "@com.mgmtp.a12.widgets/widgets-core";
import type { ContentBoxProps } from "@com.mgmtp.a12.widgets/widgets-core";
import { ContentBox, ButtonGroup, InputElements, ProgressIndicator } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { RelationshipEngineEvents } from "../../../../models/index.js";
import { ModelSelectors } from "../../../../store/index.js";
import { ChangelogSelectors } from "../../../../store/index.js";
import { serializeInstanceId } from "../../../../store/index.js";
import { DataHolderSelectors, RelationshipEngineDataHolder } from "../../../../store/index.js";
// eslint-disable-next-line no-restricted-imports
import {
	useRelationshipEngineComponentContext,
	RelationshipEngineComponentContextProvider
} from "../../../internal/context/ComponentContext.js";
// eslint-disable-next-line no-restricted-imports
import { useRelationshipEngineContext } from "../../../internal/context/RelationshipEngineContext.js";
import { normalizeCssLength } from "../cssLength.js";
import type { DualPaneNG } from "../dualPane/DualPane.js";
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
	const label = useResolveRelationshipLabel(uiModel, activityId);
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

	const oeComponentMap = React.useMemo(() => {
		return {
			...OEDefaultComponentMap,
			TableBody: CustomTableBody
		};
	}, []);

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
		<>
			<InputElements.Label label={label} />
			<RelationshipEngineComponentContextProvider
				activityId={activityId}
				uiModel={uiModel}
				dataHolderDescriptor={selectedItemsDataHolderDescriptor}
				instanceId={instanceId}
				sourceDocRef={selectedSourceDocRef}>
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
						componentMap={oeComponentMap}
						widgetMap={oeWidgetMap}
						rowActionStyling={selectedItemsRowActionStyling}
						rowStyling={selectedItemsRowStyling}
					/>
					{(editButton || addButton) && (
						<ButtonGroup alignment="right" className={"-u-margin-t-sm"}>
							{editButton && (
								<Button buttonElement={editButton} onClick={handleEditClick} disabled={effectiveReadonly} />
							)}
							{addButton && <Button buttonElement={addButton} onClick={handleAddClick} disabled={effectiveReadonly} />}
						</ButtonGroup>
					)}
					{selectedItemsDataHolderLoadingState === "loading" && <ProgressIndicator />}
				</div>
			</RelationshipEngineComponentContextProvider>
		</>
	);
}

const CustomContentBox = (props: ContentBoxProps) => {
	return <ContentBox {...props} className="-u-padding-0" />;
};

function CustomTableBody(props: TableBody.Props) {
	const { activityId, uiModel, sourceDocRef } = useRelationshipEngineComponentContext();
	const excludeMode = useSelector(ModelSelectors.isExcludeMode(activityId, uiModel.content.relationshipName));
	const lifecycle = useSelector(
		excludeMode
			? ChangelogSelectors.lifecycleStatesByLink(
					activityId,
					sourceDocRef,
					uiModel.content.relationshipName,
					uiModel.content.targetRole
				)
			: ChangelogSelectors.lifecycleStatesByDoc(
					activityId,
					sourceDocRef,
					uiModel.content.relationshipName,
					uiModel.content.targetRole
				)
	);
	const data = props.data.filter(function filterRemovedRows(row) {
		const matchKey = excludeMode ? row.linkId : row.id;

		if (matchKey === undefined) {
			return true;
		}

		return !lifecycle.removed.includes(matchKey);
	});

	return <OEDefaultComponentMap.TableBody data={data} />;
}
