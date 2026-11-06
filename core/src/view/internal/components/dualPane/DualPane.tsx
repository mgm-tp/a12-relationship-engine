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

import { styled } from "styled-components";

import { DefaultComponentMap as OEDefaultComponentMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { OverviewEngineActions, Events as OverviewEvents } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { JSONDocument, OverviewModel, OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import {
	LayoutGrid,
	ContentBox,
	ButtonGroup,
	InputElements,
	type RowStyles,
	ProgressIndicator,
	type LayoutGridProps,
	type ContentBoxProps
} from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { RelationshipEngineEvents } from "../../../../models/index.js";
import {
	ModelSelectors,
	ChangelogSelectors,
	DataHolderSelectors,
	serializeInstanceId,
	RelationshipEngineDataHolder
} from "../../../../store/index.js";
// eslint-disable-next-line no-restricted-imports
import { RelationshipEngineComponentContextProvider } from "../../../internal/context/ComponentContext.js";
// eslint-disable-next-line no-restricted-imports
import { useRelationshipEngineContext } from "../../../internal/context/RelationshipEngineContext.js";
import { normalizeCssLength } from "../cssLength.js";
import { Button } from "../shared/Button.js";
import { useAvailableItemsRowActionStyling } from "../shared/useAvailableItemsRowActionStyling.js";
import { useAvailableItemsRowStyling } from "../shared/useAvailableItemsRowStyling.js";
import { useEffectiveReadonly } from "../shared/useEffectiveReadonly.js";
import { useResolveRelationshipLabel } from "../shared/useResolveRelationshipLabel.js";
import { useRowActionStyling } from "../shared/useRowActionStyling.js";
import { useRowStyling } from "../shared/useRowStyling.js";
import { useSelectedItemsRowActionStyling } from "../shared/useSelectedItemsRowActionStyling.js";
import { useSelectedItemsRowStyling } from "../shared/useSelectedItemsRowStyling.js";
import { useSourceDocRefForDescriptor } from "../shared/useSourceDocRefForDescriptor.js";

import { LinkPaneHeading } from "./LinkPaneHeading.js";
import { useAlreadyLinkedDocRefs } from "./useAlreadyLinkedDocRefs.js";

const DualPaneGrid = styled(LayoutGrid.Grid)`
	background-color: ${({ theme }) => theme.colors.background.secondaryBackground};
`;

/**
 * @experimental
 * Namespace for DualPaneNG component props.
 */
export namespace DualPaneNG {
	/** Pane discriminator for customization callbacks. @experimental */
	export type PaneContext = { readonly pane: "availableItems" | "selectedItems" };

	/** @experimental */
	export interface Props {
		uiModel: RelationshipUiModel;
		activityId: string;
		readonly?: boolean;
		/** HTML id for the validation bar's jump link; already prefixed with `uiIdPrefix`. @experimental */
		uiId?: string;
		/**
		 * When DualPaneNG is used inside an edit dialog (e.g., from TableListNG),
		 * this should be the parent component's instanceId so data holders can be shared.
		 * FIXME: This is not the intended behavior
		 */
		parentInstanceId?: string;
		/** Row styling callback; receives pane context alongside the row for per-pane differentiation. @experimental */
		rowStyling?: (params: { row: JSONDocument; rowIndex: number } & DualPaneNG.PaneContext) => RowStyles;
		/** Row action styling callback; receives pane context for per-pane differentiation. @experimental */
		rowActionStyling?: (
			params: { row: JSONDocument; button: OverviewModel.Button } & DualPaneNG.PaneContext
		) => OverviewEngineApi.RowActionStyling.IndividualRowActionState | undefined;
	}
}

/**
 * @experimental
 * Displays available and selected items of a relationship side by side for selection.
 */
export function DualPaneNG(props: DualPaneNG.Props) {
	const dispatch = useDispatch();
	const { activityId, uiModel, parentInstanceId, rowStyling, rowActionStyling, readonly, uiId } = props;
	const effectiveReadonly = useEffectiveReadonly(activityId, readonly);
	const { content } = uiModel;
	const component = content.component;
	const label = useResolveRelationshipLabel(uiModel, activityId);
	// parentInstanceId wins when set (edit-dialog reuse)
	const instanceId = React.useMemo(
		() => parentInstanceId ?? serializeInstanceId(uiModel.header.id, component.componentType),
		[parentInstanceId, component.componentType, uiModel.header.id]
	);

	const selectedItemsDataHolderDescriptor = React.useMemo(() => {
		return {
			type: "selected",
			feature: "relationship",
			instanceId
		} satisfies RelationshipEngineDataHolder.SelectedItemsDataHolder["descriptor"];
	}, [instanceId]);

	const availableItemsDataHolderDescriptor = React.useMemo(() => {
		return {
			type: "available",
			feature: "relationship",
			instanceId
		} satisfies RelationshipEngineDataHolder.AvailableItemsDataHolder["descriptor"];
	}, [instanceId]);

	const availableItemsDataHolderLoadingStateSelector = React.useCallback(
		(state: object) => {
			return DataHolderSelectors.byDescriptor(
				activityId,
				availableItemsDataHolderDescriptor,
				RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance
			)(state)?.loadingState;
		},
		[activityId, availableItemsDataHolderDescriptor]
	);
	const availableItemsDataHolderLoadingState = useSelector(availableItemsDataHolderLoadingStateSelector);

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

	const availableItemsOverviewModelName =
		component.availableItemsOverviewModel ?? component.editConfiguration?.availableItemsOverviewModel;
	const { selectedItemsOverviewModel } = component;

	const excludeMode = useSelector(ModelSelectors.isExcludeMode(activityId, content.relationshipName));

	const availableSourceDocRef = useSourceDocRefForDescriptor(activityId, availableItemsDataHolderDescriptor);
	const selectedSourceDocRef = useSourceDocRefForDescriptor(activityId, selectedItemsDataHolderDescriptor);

	const availableItemsLifecycle = useSelector(
		ChangelogSelectors.lifecycleStatesByDoc(
			activityId,
			availableSourceDocRef,
			content.relationshipName,
			content.targetRole
		)
	);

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

	const alreadyLinked = useAlreadyLinkedDocRefs(
		activityId,
		availableItemsDataHolderDescriptor,
		content.relationshipName
	);

	const internalAvailableItemsRowStyling = useAvailableItemsRowStyling(
		availableItemsLifecycle,
		alreadyLinked,
		excludeMode
	);
	const internalSelectedItemsRowStyling = useSelectedItemsRowStyling(activityId, selectedItemsLifecycle, excludeMode);
	const availableItemsRowStyling = useRowStyling(
		internalAvailableItemsRowStyling,
		rowStyling,
		"availableItems",
		effectiveReadonly
	);
	const selectedItemsRowStyling = useRowStyling(
		internalSelectedItemsRowStyling,
		rowStyling,
		"selectedItems",
		effectiveReadonly
	);

	const OverviewEngine = useRelationshipEngineContext((ctx) => ctx.componentMap.OverviewEngine);
	const widgetMap = useRelationshipEngineContext((ctx) => ctx.widgetMap);

	// Extract OE-relevant widgets from RE WidgetMap (strip RE-specific entries)
	const oeWidgetMap = React.useMemo(() => {
		const { Autocomplete: _autocomplete, ...oeWidgets } = widgetMap;

		return { ...oeWidgets, ContentBox: CustomContentBox };
	}, [widgetMap]);

	const availableItemsComponentMap = React.useMemo(() => {
		return { ...OEDefaultComponentMap };
	}, []);

	const selectedItemsComponentMap = React.useMemo(() => {
		return {
			...OEDefaultComponentMap,
			Heading: LinkPaneHeading
		};
	}, []);

	const internalAvailableItemsRowActionStyling = useAvailableItemsRowActionStyling(
		availableItemsLifecycle,
		alreadyLinked,
		excludeMode
	);
	const internalSelectedItemsRowActionStyling = useSelectedItemsRowActionStyling(selectedItemsLifecycle, excludeMode);
	const availableItemsRowActionStyling = useRowActionStyling(
		internalAvailableItemsRowActionStyling,
		rowActionStyling,
		"availableItems",
		effectiveReadonly
	);
	const selectedItemsRowActionStyling = useRowActionStyling(
		internalSelectedItemsRowActionStyling,
		rowActionStyling,
		"selectedItems",
		effectiveReadonly
	);

	const buttons = component.buttons ?? [];
	const addButton = buttons.find((b) => b.event === RelationshipEngineEvents.ADD_DOCUMENT);

	const handleAddClick = React.useCallback(() => {
		dispatch(
			OverviewEngineActions.event({
				activityId,
				dataHolderDescriptor: selectedItemsDataHolderDescriptor,
				engineAction: OverviewEvents.onEventButtonClicked({ event: RelationshipEngineEvents.ADD_DOCUMENT })
			})
		);
	}, [dispatch, activityId, selectedItemsDataHolderDescriptor]);

	const columnHeight: LayoutGridProps.ColumnHeight | undefined = React.useMemo(() => {
		const height = uiModel.content.component.height;

		if (height !== undefined) {
			const normalizedHeight = normalizeCssLength(height);

			return { lg: normalizedHeight, md: normalizedHeight, sm: normalizedHeight, xs: normalizedHeight };
		}

		return undefined;
	}, [uiModel.content.component.height]);

	const defaultColumnSize: LayoutGridProps.ColumnSize = React.useMemo(() => ({ lg: 6, md: 6, sm: 6 }), []);

	return (
		<>
			<InputElements.Label label={label} />
			<DualPaneGrid noGutter id={uiId}>
				<LayoutGrid.Row>
					<LayoutGrid.Column size={defaultColumnSize} height={columnHeight}>
						<RelationshipEngineComponentContextProvider
							activityId={activityId}
							uiModel={uiModel}
							dataHolderDescriptor={availableItemsDataHolderDescriptor}
							instanceId={instanceId}
							sourceDocRef={availableSourceDocRef}>
							<OverviewEngine
								embedded
								name={`candidate_${instanceId}`}
								activityId={props.activityId}
								dataHolderDescriptor={availableItemsDataHolderDescriptor}
								overviewModelName={availableItemsOverviewModelName}
								paneType="candidate"
								uiModel={uiModel}
								rowStyling={availableItemsRowStyling}
								componentMap={availableItemsComponentMap}
								widgetMap={oeWidgetMap}
								rowActionStyling={availableItemsRowActionStyling}
							/>
						</RelationshipEngineComponentContextProvider>
						{availableItemsDataHolderLoadingState === "loading" && <ProgressIndicator />}
					</LayoutGrid.Column>
					<LayoutGrid.Column size={defaultColumnSize} height={columnHeight}>
						<RelationshipEngineComponentContextProvider
							activityId={activityId}
							uiModel={uiModel}
							dataHolderDescriptor={selectedItemsDataHolderDescriptor}
							instanceId={instanceId}
							sourceDocRef={selectedSourceDocRef}>
							<OverviewEngine
								embedded
								name={`link_${instanceId}`}
								activityId={props.activityId}
								dataHolderDescriptor={selectedItemsDataHolderDescriptor}
								overviewModelName={selectedItemsOverviewModel}
								paneType="link"
								uiModel={uiModel}
								rowStyling={selectedItemsRowStyling}
								componentMap={selectedItemsComponentMap}
								widgetMap={oeWidgetMap}
								rowActionStyling={selectedItemsRowActionStyling}
							/>
						</RelationshipEngineComponentContextProvider>
						{selectedItemsDataHolderLoadingState === "loading" && <ProgressIndicator />}
					</LayoutGrid.Column>
				</LayoutGrid.Row>
				{addButton && (
					<LayoutGrid.Row>
						<ButtonGroup alignment="right">
							<Button buttonElement={addButton} onClick={handleAddClick} disabled={effectiveReadonly} />
						</ButtonGroup>
					</LayoutGrid.Row>
				)}
			</DualPaneGrid>
		</>
	);
}

const CustomContentBox = (props: ContentBoxProps) => {
	return <ContentBox {...props} className="-u-padding-b-base" />;
};
