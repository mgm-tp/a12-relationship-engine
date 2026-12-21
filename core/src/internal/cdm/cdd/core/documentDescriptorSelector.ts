// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { type DocumentDescriptor, FormActivity } from "@com.mgmtp.a12.formengine/formengine-core";
import { type EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { assertCondition } from "../../../shared/assertion.js";

import { isSetCdd } from "../redux/dhReducersImpl.js";

import { getNearestDocumentDescriptor } from "./converter/docRefResolver.js";

/**
 * @internal
 */
export function cddDocumentDescriptorSelector(
	state: object,
	activityId: string,
	documentPath: EntityInstancePath
): DocumentDescriptor {
	const data = ActivitySelectors.data(activityId)(state);

	return isSetCdd(data) ? getNearestDocumentDescriptor(data, documentPath) : defaultDocumentDescriptorSelector(data);
}

function defaultDocumentDescriptorSelector(data: object | undefined): DocumentDescriptor {
	assertCondition(FormActivity.Data.SingleDocumentData.isInstance(data));

	return {
		documentId: data.document.id,
		documentModelName: data.document.modelId
	};
}
