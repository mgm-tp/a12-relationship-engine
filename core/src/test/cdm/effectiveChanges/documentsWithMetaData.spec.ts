// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { documentsWithMetaData } from "../../../internal/cdm/cdd/core/effectiveChanges/documentsWithMetaData.js";
import type { DgChangeLog, DocumentGraph } from "../../../internal/documentGraph/core/index.js";

describe("com.mgmtp.a12.relationshipengine-core.extensions.cdm.documentGraph", () => {
	describe("documentsWithMetaData", () => {
		test("returns all document-related changes of the document graph", () => {
			const documentGraph: DocumentGraph = {
				documents: {
					byDocRef: {
						doc1: {
							docRef: "doc1",
							document: {},
							loadingState: "loaded",
							documentModelName: "doc"
						},
						doc2: {
							docRef: "doc2",
							document: {},
							loadingState: "loaded",
							documentModelName: "doc"
						},
						doc3: {
							docRef: "doc3",
							document: {},
							loadingState: "loaded",
							documentModelName: "doc"
						}
					}
				},
				links: {
					byId: {},
					linkIdsByDocId: {}
				}
			};

			const changeLog: DgChangeLog = {
				changeCounter: 0,
				changes: [
					{
						kind: "docChanged",
						docRef: "doc1"
					},
					{
						kind: "docChanged",
						docRef: "doc3"
					}
				]
			};

			const result = documentsWithMetaData(documentGraph, changeLog);

			expect(result).toEqual(
				expect.arrayContaining([
					{
						mutation: "modified",
						document: {
							content: {},
							docRef: "doc1",
							documentModelName: "doc"
						}
					},
					{
						mutation: "modified",
						document: {
							content: {},
							docRef: "doc3",
							documentModelName: "doc"
						}
					}
				])
			);
		});

		test("throws an error if a change refers to a non-existent document", () => {
			const documentGraph: DocumentGraph = {
				documents: {
					byDocRef: {}
				},
				links: {
					byId: {},
					linkIdsByDocId: {}
				}
			};

			const changeLog: DgChangeLog = {
				changeCounter: 0,
				changes: [
					{
						kind: "docChanged",
						docRef: "doc1"
					}
				]
			};

			expect(() => documentsWithMetaData(documentGraph, changeLog)).toThrow(
				"Cannot handle addition/change of document [docRef: doc1] that is not part of the document graph!"
			);
		});

		test("throws an error if a change refers to a document which is not in loading state 'loaded'", () => {
			const documentGraph: DocumentGraph = {
				documents: {
					byDocRef: {
						doc1: {
							docRef: "doc1",
							loadingState: "loading"
						}
					}
				},
				links: {
					byId: {},
					linkIdsByDocId: {}
				}
			};

			const changeLog: DgChangeLog = {
				changeCounter: 0,
				changes: [
					{
						kind: "docChanged",
						docRef: "doc1"
					}
				]
			};

			expect(() => documentsWithMetaData(documentGraph, changeLog)).toThrow(
				"An added or changed document must be in loadingState 'loaded'."
			);
		});

		test("throws an error if a docChanged change is followed by a docAdded change for the same document", () => {
			const documentGraph: DocumentGraph = {
				documents: {
					byDocRef: {
						doc1: {
							docRef: "doc1",
							loadingState: "loaded",
							document: {},
							documentModelName: "doc"
						},
						doc2: {
							docRef: "doc2",
							loadingState: "loaded",
							document: {},
							documentModelName: "doc"
						}
					}
				},
				links: {
					byId: {},
					linkIdsByDocId: {}
				}
			};

			const changeLog: DgChangeLog = {
				changeCounter: 0,
				changes: [
					{
						kind: "docChanged",
						docRef: "doc1"
					},
					{
						kind: "docChanged",
						docRef: "doc2"
					},
					{
						kind: "docAdded",
						docRef: "doc1"
					}
				]
			};

			expect(() => documentsWithMetaData(documentGraph, changeLog)).toThrow(
				"Cannot handle 'docAdded' change for document [doc1] that was already used in earlier changes."
			);
		});
	});
});
