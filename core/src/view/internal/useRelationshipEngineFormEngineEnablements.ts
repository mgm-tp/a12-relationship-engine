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

import { useMemo } from "react";
import { useSelector } from "react-redux";

import type { EnablementByButtonName, FormEngineViews } from "@com.mgmtp.a12.formengine/formengine-core";
import { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

import { UiStateSelectors } from "../../store/index.js";

import { eventButtonNames } from "./eventButtonNames.js";

/**
 * Computes the `enablements` for the given Activity's form view, additively disabling every EVENT button while a
 * child Activity is active, passing every other member of `base` through unchanged and never re-enabling an
 * already-disabled button.
 * @internal
 */
export function useRelationshipEngineFormEngineEnablements(
	activityId: string,
	base?: FormEngineViews.FormEngineProps["enablements"]
): FormEngineViews.FormEngineProps["enablements"] {
	const hasChild = useSelector(UiStateSelectors.hasActiveChildActivity(activityId));
	const formModel = useSelector((state) => FormEngineSelectors.models(activityId)(state)?.formModel);

	return useMemo(() => {
		const names = hasChild && formModel ? eventButtonNames(formModel) : [];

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
