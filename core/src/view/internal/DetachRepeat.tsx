// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { type FormModelMap, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

import { useRelationshipUiModelComponent } from "./useRelationshipUiModelComponent.js";

/** @internal */
export function DetachedRepeat(props: FormModelMap.FormModelComponentProps<FormModel.DetachedRepeat>): React.ReactNode {
	const rendered = useRelationshipUiModelComponent(props, "amber");

	if (rendered === undefined) {
		return <DefaultFormModelMap.DetachedRepeat.component {...props} />;
	}

	return rendered;
}
