// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { useMemo } from "react";
import { useSelector } from "react-redux";

import type { EnablementByButtonName, FormEngineViews } from "@com.mgmtp.a12.formengine/formengine-core";
import { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

import { UiStateSelectors } from "../../store/index.js";

import { disableableButtonNames } from "./disableableButtonNames.js";

/**
 * Computes the `enablements` for the given Activity's form view, additively disabling every EVENT and NAVIGATION
 * button while a child Activity is active, passing every other member of `base` through unchanged and never
 * re-enabling an already-disabled button.
 * @internal
 */
export function useRelationshipEngineFormEngineEnablements(
	activityId: string,
	base?: FormEngineViews.FormEngineProps["enablements"]
): FormEngineViews.FormEngineProps["enablements"] {
	const hasChild = useSelector(UiStateSelectors.hasActiveChildActivity(activityId));
	const formModel = useSelector((state) => FormEngineSelectors.models(activityId)(state)?.formModel);

	return useMemo(() => {
		const names = hasChild && formModel ? disableableButtonNames(formModel) : [];

		if (names.length === 0) {
			return base;
		}

		const byButtonName = names.reduce<EnablementByButtonName>(
			(entries, name) => ({ ...entries, [name]: { ...base?.byButtonName?.[name], disabled: true } }),
			{ ...base?.byButtonName }
		);

		return { ...base, byButtonName };
	}, [base, formModel, hasChild]);
}
