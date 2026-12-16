// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as React from "react";
import { useSelector } from "react-redux";

import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { OverviewEngineSelectors } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

/**
 * Copy of the crud hook to return the document model info of the overview model from the model graph
 */
export function useDocumentModelType(activityId: string, modelGraph: ModelGraph): ModelGraph.DocumentModel | undefined {
	const modelsState = useSelector(OverviewEngineSelectors.modelsState(activityId));

	return React.useMemo(() => {
		if (!modelsState) {
			return undefined;
		}

		return findDocumentModelType(modelsState.documentModel.header.id, modelGraph);
	}, [modelGraph, modelsState]);
}

function findDocumentModelType(dmName: string, modelGraph: ModelGraph): ModelGraph.DocumentModel {
	// when the referenced DM is a CDM, it won't be found in the `documentModels` list of the model graph,
	// so we use its root instead
	const documentModelName =
		modelGraph.composeDocumentModels.find((cdm) => cdm.modelId === dmName)?.rootDocumentModelId ?? dmName;

	const dmType = modelGraph.documentModels.find((dm) => dm.modelId === documentModelName);

	// if not found, modelGraph is either empty or incomplete, just assume default case (no heterogeneity, so no variant selection)
	return dmType ?? { modelId: dmName, relations: null, subTypes: null };
}
