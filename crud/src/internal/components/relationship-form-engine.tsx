// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * This is a customized Form Engine view with support for Relationships.
 *
 * The customization is necessary because there is no out-of-the-box solution
 * for the display of error messages yet.
 */

import React, { useContext } from "react";
import { useDispatch, useSelector } from "react-redux";

import { ActivitySelectors, type View, ViewViews } from "@com.mgmtp.a12.client/client-core";
import {
	FormEngineActions,
	FormEngineStateAdapter,
	FormEngineViews,
	type FormModel,
	DefaultFormModelMap,
	type FormModelMap
} from "@com.mgmtp.a12.formengine/formengine-core";
import {
	cddActivityStateAdapter,
	RelationshipFormModelMap
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

import { areStatePropsEqual } from "../utils/are-state-props-equal.js";

import { ErrorPanel } from "./error-panel.js";

const ANNOTATION = "ErrorPanel";

const CustomFormModelMap: FormModelMap = {
	...DefaultFormModelMap,
	...RelationshipFormModelMap,
	Screen: { component: CustomScreen },
	CustomScreenElement: { component: CustomScreenElement }
};

/** @internal */
export function RelationshipFormEngineView(props: View): React.ReactNode {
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
	const screenWithErrorPanel = {
		...props.modelElement,
		screenElements: [
			{
				type: "CustomScreenElement",
				id: props.modelElement.id + "-ErrorPanel",
				name: "ErrorPanel",
				annotations: [{ name: ANNOTATION }]
			},
			...props.modelElement.screenElements
		] as ReadonlyArray<FormModel.ScreenElement>
	};
	return <DefaultFormModelMap.Screen.component {...props} modelElement={screenWithErrorPanel} />;
}

function customScreenElementIsErrorPanel(customScreenElement: FormModel.CustomScreenElement): boolean {
	return !!customScreenElement.annotations?.some(({ name }) => name === ANNOTATION);
}

function CustomScreenElement(
	props: FormModelMap.FormModelComponentProps<FormModel.CustomScreenElement>
): React.ReactNode {
	const { activityId } = useContext(ViewViews.ActivityContext) ?? {};
	if (activityId && customScreenElementIsErrorPanel(props.modelElement)) {
		return <ErrorPanel activityId={activityId} />;
	} else {
		return <RelationshipFormModelMap.CustomScreenElement.component {...props} />;
	}
}
