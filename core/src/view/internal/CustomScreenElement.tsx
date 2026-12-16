// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { type FormModelMap, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

import { useRelationshipUiModelComponent } from "./useRelationshipUiModelComponent.js";

/** @internal */
export function CustomScreenElement(
	props: FormModelMap.FormModelComponentProps<FormModel.CustomScreenElement> & FormModelMap.CustomScreenElementProps
): React.ReactNode {
	const rendered = useRelationshipUiModelComponent(props, "blue");

	if (rendered === undefined) {
		return <DefaultFormModelMap.CustomScreenElement.component {...props} />;
	}

	return rendered;
}
