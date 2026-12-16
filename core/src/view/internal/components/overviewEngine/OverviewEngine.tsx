// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { useSelector } from "react-redux";

import { Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import {
	DefaultWidgetMap as OEDefaultWidgetMap,
	OverviewActivity,
	OverviewEngineFactories,
	OverviewEngineSelectors,
	type DataGraph as OEDataGraph,
	type WidgetMap as OEWidgetMap
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { DataTable as WidgetsDataTable } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { UiStateSelectors } from "../../../../store/index.js";
import { useRelationshipEngineComponentSelector } from "../../context/ComponentContext.js";

import { relationshipEngineDataTable } from "./RelationshipEngineTable.js";
import { usePatchedOEDataGraph } from "./usePatchedOEDataGraph.js";

/**
 * Props for the OverviewEngineNG wrapper component.
 * @experimental
 */
export namespace OverviewEngineNG {
	/** @experimental */
	export interface Props extends OverviewEngineFactories.ViewComponentProps {
		/** Which pane this OE represents. */
		readonly paneType: "candidate" | "link" | "tableList";
		/** The UI model that owns this OE instance. */
		readonly uiModel: RelationshipUiModel;
	}
}

/**
 * Default OverviewEngineNG wrapper that delegates to `OverviewEngineFactories.ViewComponent`.
 * @experimental
 */
export function OverviewEngineNG(props: OverviewEngineNG.Props): React.ReactNode {
	const { paneType, uiModel, activityId, ...oeProps } = props;

	const hasActiveChildActivity = useSelector(UiStateSelectors.hasActiveChildActivity(activityId));
	// Only probes OE's uiState selector while locked: the override is unused otherwise, and this keeps
	// a sibling pane's identical lookup (e.g. DualPane's two panes) from recomputing this one for nothing.
	const uiStateSelector = React.useMemo(() => {
		if (!hasActiveChildActivity) {
			return () => undefined;
		}

		return OverviewEngineSelectors.uiState(activityId, {
			filterStateSelectors: props.filterStateSelectors,
			descriptor: props.dataHolderDescriptor,
			overviewModelName: props.overviewModelName
		});
	}, [
		hasActiveChildActivity,
		activityId,
		props.filterStateSelectors,
		props.dataHolderDescriptor,
		props.overviewModelName
	]);
	const uiState = useSelector(uiStateSelector);
	const lockedUiState = React.useMemo(
		() => (hasActiveChildActivity ? { ...uiState, disabled: true } : undefined),
		[hasActiveChildActivity, uiState]
	);

	const findDataHolder = React.useCallback(
		(activity: Activity): Activity.DataHolder | undefined => {
			if (props.dataHolderDescriptor) {
				return activity.dataHolders.find(Activity.DataHolder.hasDescriptor(props.dataHolderDescriptor));
			}

			return Activity.findDefaultDataHolder(activity);
		},
		[props.dataHolderDescriptor]
	);

	const dataHolderDataSelector = React.useMemo(() => {
		return ActivitySelectors.activityPropById(activityId, (activity) => findDataHolder(activity)?.data);
	}, [activityId, findDataHolder]);
	const dataHolderData = useSelector(dataHolderDataSelector);

	const sourceDocRef = useRelationshipEngineComponentSelector((ctx) => ctx.sourceDocRef);

	const documentListData: OverviewActivity.Data.DocumentListData | undefined = React.useMemo(() => {
		return OverviewActivity.Data.DocumentListData.isInstance(dataHolderData) ? dataHolderData : undefined;
	}, [dataHolderData]);

	const oeDataGraph: OEDataGraph | undefined = React.useMemo(() => {
		const documents = oeProps.data ?? documentListData?.documents;
		const links = oeProps.links ?? documentListData?.links;

		if (!documents) {
			return undefined;
		}

		return { documents, links };
	}, [documentListData?.documents, documentListData?.links, oeProps.data, oeProps.links]);
	const patchedDataGraph = usePatchedOEDataGraph(paneType, uiModel, activityId, oeDataGraph, sourceDocRef);

	// Wrap the DataTable widget for all pane types, so clicks on drafting rows reach the Relationship Engine. Without
	// a widget map, or without a DataTable in it, Overview Engine falls back to its defaults, which are wrapped too.
	const widgetMap = React.useMemo((): OEWidgetMap => {
		const map = oeProps.widgetMap ?? OEDefaultWidgetMap;
		const DataTable = map.DataTable ?? (WidgetsDataTable as NonNullable<OEWidgetMap["DataTable"]>);

		return { ...map, DataTable: relationshipEngineDataTable(DataTable) };
	}, [oeProps.widgetMap]);

	// The panes render with Overview Engine's DataTable only, whatever the props passed to the pane.
	const viewProps = {
		activityId,
		...oeProps,
		enableDataTable: true,
		widgetMap,
		...(patchedDataGraph && { data: patchedDataGraph.documents, links: patchedDataGraph.links }),
		...(lockedUiState && ({ uiState: lockedUiState } as Partial<OverviewEngineFactories.ViewComponentProps>))
	};

	return <OverviewEngineFactories.ViewComponent {...viewProps} />;
}
