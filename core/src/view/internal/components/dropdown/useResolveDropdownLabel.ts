// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { useSelector } from "react-redux";

import { LocaleSelectors } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { ModelSelectors } from "../../../../store/index.js";
import { resolveElementRefLabel, useResolveRelationshipLabel } from "../shared/useResolveRelationshipLabel.js";

/** @internal */
export function useResolveDropdownLabel(uiModel: RelationshipUiModel): string {
	const label = useResolveRelationshipLabel(uiModel);
	const { language } = useSelector(LocaleSelectors.locale());
	const availableItemsQueryModel = uiModel.content.component.availableItemsQueryModel;
	const elementRef = uiModel.content.component.elementRef;
	const queryModelData = useSelector(ModelSelectors.queryModel(availableItemsQueryModel ?? ""));

	return React.useMemo(() => {
		if (label !== "") {
			return label;
		}

		if (elementRef && queryModelData) {
			return resolveElementRefLabel(queryModelData.documentModel, elementRef, language) ?? "";
		}

		return "";
	}, [elementRef, label, language, queryModelData]);
}
