// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { useRef } from "react";
import { useSelector } from "react-redux";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipUiModel } from "../../models/index.js";
import { ModelSelectors } from "../../store/index.js";

/**
 * @internal
 * Custom hook that returns the relationship UI model by its model name.
 *
 * Falls back to the previous render's UI model when the form activity no longer exists.
 */
export function useRelationshipUiModel(
	uiModelName: string = "",
	activityId: string = ""
): RelationshipUiModel | undefined {
	const uiModel = useSelector(ModelSelectors.uiModelByName(uiModelName));
	const uiModelRef = useRef(uiModel);

	const exists = useSelector((s) => ActivitySelectors.activityById(activityId)(s) !== undefined);

	return exists ? uiModel : uiModelRef.current;
}
