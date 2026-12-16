// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as React from "react";
import { useDispatch, useSelector } from "react-redux";

import { type View, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import {
	FormEngineViews,
	FormEngineActions,
	type FormModelMap,
	DefaultFormModelMap,
	FormEngineStateAdapter
} from "@com.mgmtp.a12.formengine/formengine-core";
import {
	TableList,
	DualPaneSelection,
	type RelationshipViews,
	cddActivityStateAdapter,
	createRelationshipFormModelMap
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

const CustomFormModelMap: FormModelMap = {
	...DefaultFormModelMap,
	...createRelationshipFormModelMap({
		componentProvider: (config) => {
			if (config.name === "DualPaneSelection") {
				return { type: "MultiSelection", component: CustomDualPane };
			}

			if (config.name === "TableList") {
				return { type: "List", component: CustomTableList };
			}

			return undefined;
		}
	})
};

export function CustomRelationshipFormEngine(props: View): React.ReactNode {
	const stateProps = useSelector((state: object) => {
		const activity = ActivitySelectors.activityById(props.activityId)(state);

		if (!activity) {
			return {};
		}

		const adaptedState = cddActivityStateAdapter(activity)(state);

		return FormEngineStateAdapter.mapStateToProps(adaptedState, {
			...props,
			formModelMap: CustomFormModelMap
		});
	});
	const dispatch = useDispatch();

	const dispatchProps = FormEngineActions.mapDispatchToProps(dispatch, props);

	return <FormEngineViews.FormEngineTpl {...props} {...stateProps} {...dispatchProps} />;
}

function CustomDualPane(props: RelationshipViews.MultiSelectionProps) {
	const assignments = React.useMemo(() => {
		if (props.assignments.loadingState !== "loaded") {
			return props.assignments;
		}

		return { ...props.assignments, data: [...props.assignments.data].sort(sortFunction) };
	}, [props.assignments]);

	return (
		<>
			<h3>Customized DualPane - Selected items are sorted DESC</h3>
			<DualPaneSelection {...props} assignments={assignments} />
		</>
	);
}

function CustomTableList(props: RelationshipViews.ListProps) {
	const assignments = React.useMemo(() => {
		if (props.items.loadingState !== "loaded") {
			return props.items;
		}

		return { ...props.items, data: [...props.items.data].sort(sortFunction) };
	}, [props.items]);

	return (
		<>
			<h3>Customized TableList - Selected items are sorted DESC</h3>
			<TableList {...props} items={assignments} />
		</>
	);
}

interface Item {
	documentJson: any | undefined;
}

const sortFunction = (a1: Item, a2: Item) => {
	const a1Name = a1.documentJson?.target?.businessPartner?.name;
	const a2Name = a2.documentJson?.target?.businessPartner?.name;

	if (a1Name === a2Name) {
		return 0;
	}

	if (a1Name > a2Name) {
		return -1;
	}

	return 1;
};
