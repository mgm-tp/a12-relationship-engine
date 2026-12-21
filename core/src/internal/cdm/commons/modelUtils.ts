// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm
 * @experimental
 */
import { type Header } from "@com.mgmtp.a12.base/base-model-api/lib/main/header/index.js";
import { type ModelPath } from "@com.mgmtp.a12.base/base-model-api/lib/main/model/index.js";
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";
import { DocumentServiceFactory } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/facade.js";

export function queryRootName(documentModel: DocumentModel): string | undefined {
	return resolveHeaderAnnotationOrUndefined(documentModel.header, "cdm.queryRoot");
}

/** @internal */
export function resolveAnnotation(dmElement: DocumentModel.Element, name: string): string {
	const value = resolveAnnotationOrUndefined(dmElement, name);
	if (typeof value !== "string") {
		throw new Error(`Annotation with name "${name}" is not of type string.`);
	}
	return value;
}

/** @internal */
export function resolveAnnotationOrUndefined(dmElement: DocumentModel.Element, name: string): string | undefined {
	return dmElement?.annotations?.find((annotation) => annotation.name === name)?.value;
}

/** @internal */
export function resolveHeaderAnnotation(header: Header, name: string): string {
	const value = resolveHeaderAnnotationOrUndefined(header, name);
	if (typeof value !== "string") {
		throw new Error(`Annotation with name "${name}" is not of type string.`);
	}
	return value;
}

/** @internal */
export function resolveHeaderAnnotationOrUndefined(header: Header, name: string): string | undefined {
	return header.annotations?.find((a) => a.name === name)?.value;
}

/** @internal */
export function deserializeDocumentModel(serializedDM: object): DocumentModel {
	const serializer = new DocumentServiceFactory().getDocumentModelSerializer();
	return serializer.deserialize(JSON.stringify(serializedDM));
}

/** @internal */
export function findModelElementByPath(model: DocumentModel, targetPath: ModelPath): DocumentModel.Element | undefined {
	if (targetPath.length === 0) {
		return model.content.modelRoot;
	}

	return new DocumentServiceFactory().getDocumentModelSearchService(model).getByPath(targetPath);
}

/** @internal */
export function isNonRepeatableGroup(el: DocumentModel.Group | DocumentModel.Field): boolean {
	return el.type === "Group" && el.repeatability === 1;
}

/** @internal */
export function assertIsNonRepeatableGroup(el: DocumentModel.Element): asserts el is DocumentModel.Group {
	if (!isNonRepeatableGroup(el)) {
		throw new Error("Not a non-repeatable group");
	}
}
