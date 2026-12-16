// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { ActivityActions } from "@com.mgmtp.a12.client/client-core";
import { NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";
import { THUMBNAIL_SLICE } from "@com.mgmtp.a12.client/client-core/a12internal";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { FormActivity } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { ensureDynamicLinkFormModule } from "./dynamicLinkFormModule.js";

/** @internal */
export interface OpenLinkFormActivityParams {
	readonly activityId: string;
	readonly formModel: FormModel;
	readonly documentModel: DocumentModel;
	readonly sourceDocRef: string;
	readonly sourceRole: string;
	readonly relationshipName: string;
	readonly targetDocRef: string;
	readonly targetRole: string;
	/** For edit: existing link ID. Absence indicates a new link. */
	readonly linkId?: string;
	/** For edit: existing link document reference. */
	readonly linkDocRef?: string;
	/** For edit: existing link document data. */
	readonly linkDocument?: object;
	/** Group path for grouped relationships (serialized). */
	readonly groupPath?: string;
	/** Mark as single-selection for post-add cleanup. */
	readonly singleSelection?: boolean;
	/** Parent activity thumbnail slice, propagated to the child default data holder. */
	readonly thumbnails?: Record<string, string>;
}

/**
 * Builds an `ActivityActions.create` action for opening a link form sub-activity.
 * Usable from both middleware (`store.dispatch`) and sagas (`yield* put`).
 *
 * @remarks Also registers the dynamic link form module as a side-effect.
 * @internal
 */
export function buildOpenLinkFormAction(params: OpenLinkFormActivityParams): ReturnType<typeof ActivityActions.create> {
	const { formModel, documentModel, linkId, linkDocRef, linkDocument, groupPath, singleSelection, thumbnails } = params;

	ensureDynamicLinkFormModule({
		linkFormModel: formModel.header.id,
		linkDocumentModel: documentModel.header.id
	});

	const isEdit = linkId !== undefined;

	const document: FormActivity.Data.SingleDocumentData["document"] = linkDocument
		? { ...linkDocument, id: linkDocRef ?? NEW_INSTANCE_IDENTIFIER, modelId: documentModel.header.id }
		: { id: NEW_INSTANCE_IDENTIFIER, modelId: documentModel.header.id };

	return ActivityActions.create({
		activityDescriptor: {
			model: documentModel.header.id,
			instance: linkDocRef ?? NEW_INSTANCE_IDENTIFIER,
			dynamicLinkForm: "true",
			sourceDocRef: params.sourceDocRef,
			sourceRole: params.sourceRole,
			relationshipName: params.relationshipName,
			targetDocRef: params.targetDocRef,
			targetRole: params.targetRole,
			...(isEdit ? { selectedLinkId: linkId } : {}),
			...(linkDocRef ? { linkDocRef } : {}),
			...(groupPath ? { groupPath } : {}),
			...(singleSelection ? { singleSelection: "true" } : {})
		},
		initiatingActivityId: params.activityId,
		data: { document } satisfies FormActivity.Data.SingleDocumentData,
		loadingState: "loaded",
		slices: { [THUMBNAIL_SLICE]: thumbnails }
	});
}
