// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type DocumentModel, type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { assertObject } from "../../shared/assertion.js";
import { type DocumentGraph } from "../../documentGraph/core/documentGraph.js";
import { type DeepReadonly } from "../../documentGraph/core/utilityTypes.js";

import { type CdmData } from "./cdmData.js";

/** @internal */
export function unwrapCdmData(data: CdmData): {
	cdm: DocumentModel;
	cdd: GroupInstance;
	documentGraph: DeepReadonly<DocumentGraph>;
} {
	const cdm = data.cddState.cdm;
	const cdd = data.cddState.cachedCdd?.cdd;
	assertObject(cdd, "Could not find cdd in data");

	return { cdm, cdd, documentGraph: data.documentGraph };
}
