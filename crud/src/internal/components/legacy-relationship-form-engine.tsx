// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * This is a customized Form Engine view with support for Relationships.
 */

import React, { useContext } from "react";
import { useDispatch, useSelector } from "react-redux";

import { type View, ViewViews, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import {
	type FormModel,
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

import { areStatePropsEqual } from "../utils/are-state-props-equal.js";

import { ErrorPanel } from "./error-panel.js";

const CustomFormModelMap: FormModelMap = {
	...DefaultFormModelMap,
	...RelationshipFormModelMap,
	Screen: { component: CustomScreen }
};

/**
 * @legacy This view is only used for the legacy relationship form engine support.
 */
export namespace LegacyRelationshipFormEngineView {
	export type Props = View & Omit<FormEngineViews.FormEngineProps, "widgetMap" | "formModelMap">;
}

/** @internal */
export function LegacyRelationshipFormEngineView(props: LegacyRelationshipFormEngineView.Props): React.ReactNode {
	const stateProps = useSelector(function engineStateSelector(state: object) {
		const activity = ActivitySelectors.activityById(props.activityId)(state);

		if (!activity) {
			return {};
		}

		const adaptedState = cddActivityStateAdapter(activity)(state);

		return FormEngineStateAdapter.mapStateToProps(adaptedState, {
			...props,
			formModelMap: CustomFormModelMap
		});
	}, areStatePropsEqual);

	const dispatch = useDispatch();

	const dispatchProps = FormEngineActions.mapDispatchToProps(dispatch, props);

	return <FormEngineViews.FormEngineTpl {...props} {...stateProps} {...dispatchProps} />;
}

function CustomScreen(props: FormModelMap.FormModelComponentProps<FormModel.Screen>): React.ReactNode {
	const { activityId } = useContext(ViewViews.ActivityContext) ?? {};

	return (
		<>
			{activityId && <ErrorPanel activityId={activityId} />}
			<DefaultFormModelMap.Screen.component {...props} />
		</>
	);
}
