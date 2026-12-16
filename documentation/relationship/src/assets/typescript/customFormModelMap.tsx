// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::customFormModelMap[]

import React from "react";

import { type FormModel, type FormModelMap, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import { RelationshipFormModelMap } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

export const CustomFormModelMap: FormModelMap = {
	...DefaultFormModelMap,
	...RelationshipFormModelMap,
	Screen: { component: CustomScreen },
	CustomScreenElement: { component: CustomScreenElement }
};

function CustomScreen(props: FormModelMap.FormModelComponentProps<FormModel.Screen>): React.ReactNode {
	// render custom screen conditionally
	const condition = props.modelElement.id === "customScreen";

	if (condition) {
		return <div>Custom screen</div>;
	}

	// fallback to the Screen from the DefaultFormModelMap
	return <DefaultFormModelMap.Screen.component {...props} />;
}

function CustomScreenElement(
	props: FormModelMap.FormModelComponentProps<FormModel.CustomScreenElement>
): React.ReactNode {
	// render custom screen element conditionally
	const condition = props.modelElement.id === "customScreenElement";

	if (condition) {
		return <div>Custom screen element</div>;
	}

	// The RelationshipFormModelMap already provides a custom screen element,
	// so it has to be returned (instead of the one from the DefaultFormModelMap)
	return <RelationshipFormModelMap.CustomScreenElement.component {...props} />;
}
// end::customFormModelMap[]
