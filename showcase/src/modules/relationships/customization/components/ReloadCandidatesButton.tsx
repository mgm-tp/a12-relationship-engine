// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
