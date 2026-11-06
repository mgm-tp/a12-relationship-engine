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

import type { FC } from "react";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { ActivityActions } from "@com.mgmtp.a12.client/client-core";
import { QueryVariableSelectors } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import { Button } from "@com.mgmtp.a12.widgets/widgets-core";

const CATEGORY_AVAILABLE_ITEMS_DATA_HOLDER: Activity.DataHolderDescriptor = {
	type: "available",
	feature: "relationship",
	instanceId: "Product-form-binding-Relations-section-cat01_RuM__DualPaneSelection"
};

/** This entry registers no automatic reload. */
export const ReloadCandidatesButton: FC<{ readonly activityId: string }> = ({ activityId }) => {
	const dispatch = useDispatch();
	const currentValues = useSelector(QueryVariableSelectors.values(activityId, CATEGORY_AVAILABLE_ITEMS_DATA_HOLDER));
	const [loadedValues, setLoadedValues] = useState(currentValues);
	const loadedFor = useRef(activityId);

	useEffect(() => {
		if (loadedFor.current !== activityId) {
			loadedFor.current = activityId;
			setLoadedValues(currentValues);
		}
	}, [activityId, currentValues]);

	const handleClick = (): void => {
		dispatch(
			ActivityActions.loadData({
				activityId,
				dataHolderDescriptors: [CATEGORY_AVAILABLE_ITEMS_DATA_HOLDER]
			})
		);

		setLoadedValues(currentValues);
	};

	return (
		<Button
			label="Reload categories"
			onClick={handleClick}
			primary
			disabled={isUpToDate(currentValues, loadedValues)}
			className="reload-candidates"
		/>
	);
};

function isUpToDate(
	current: Readonly<Record<string, string | number>>,
	loaded: Readonly<Record<string, string | number>>
): boolean {
	const keys = new Set([...Object.keys(current), ...Object.keys(loaded)]);

	return [...keys].every((key) => current[key] === loaded[key]);
}
