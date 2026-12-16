// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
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
	cddActivityStateAdapter,
	RelationshipFormModelMap
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

// tag::main[]

export function FormEngineWithRelationship(props: View): React.JSX.Element {
	const stateProps = useSelector((state: object) => {
		const activity = ActivitySelectors.activityById(props.activityId)(state);

		if (!activity) {
			return;
		}

		const adaptedState = cddActivityStateAdapter(activity)(state);

		return FormEngineStateAdapter.mapStateToProps(adaptedState, { ...props, formModelMap: CustomFormModelMap });
	});
	const dispatch = useDispatch();

	const dispatchProps = FormEngineActions.mapDispatchToProps(dispatch, props);

	return <FormEngineViews.FormEngineTpl {...props} {...stateProps} {...dispatchProps} />;
}

const CustomFormModelMap: FormModelMap = {
	...DefaultFormModelMap,
	...RelationshipFormModelMap
};

// end::main[]
