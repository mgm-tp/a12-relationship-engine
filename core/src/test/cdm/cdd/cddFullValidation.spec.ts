// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";
import type { MockStore } from "redux-mock-store";
import { test, expect, describe } from "vitest";

import type { ApplicationModel } from "@com.mgmtp.a12.client/client-core";
import {
	type Models,
	Commands,
	type FormModel,
	type EngineState,
	createUIState,
	FormEngineActions,
	createEngineMiddlewares
} from "@com.mgmtp.a12.formengine/formengine-core";
import type { Document, DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { newCddState } from "../../../internal/cdm/cdd/core/impl/cddStateImpl.js";
import { cddFormEngineMiddlewareAdapterFactory } from "../../../internal/cdm/cdd/redux/cddMiddlewareAdapterFactory.js";
import type { CdmData } from "../../../internal/cdm/cddUtils/cdmData.js";
import { filterCdmDataByRelevance } from "../../../internal/cdm/cddUtils/notRelevant/filterCdmDataByRelevance.js";
import type { DocumentGraph } from "../../../internal/documentGraph/core/index.js";
import { createTestModels } from "../../mocks/ModelsUtil.js";
import { MOCK_MODEL_GRAPH } from "../../mocks/relationships/ModelGraph.js";
import { createGeneralStore } from "../../mocks/store/store.js";
import { createActivity, createDataHolder } from "../../utils/activity.js";

describe("com.mgmtp.a12.relationshipengine-core.extensions.cdm.cdd", () => {
	describe("full validation of a cdd with a not relevant related document", () => {
		const activityId = "team-member-activity";
		const cdmName = "TeamMemberCDM";
		const formName = "TeamMemberCDM-form";
		const memberDocRef = "Member-document/m1";
		const teamDocRef = "Team-document/t1";
		const linkId = "1";
		const teamNamePath = "/TeamMember[1]/Team[1]/TeamName[1]";

		const [cdm, form] = createTestModels([
			{ name: cdmName, modelType: "document" },
			{ name: formName, modelType: "form" }
		]) as [DocumentModel, FormModel];
		const models: Models = { documentModel: cdm, formModel: form };
		const documentModels = createTestModels(
			[cdmName, "Member-document", "Team-document"].map((name) => ({ name, modelType: "document" }))
		) as DocumentModel[];

		const teamMemberModule = {
			name: "teamMember",
			menu: {
				name: "teamMember",
				label: [{ locale: "en", text: "Team member" }],
				initialActivity: { descriptor: { model: cdmName } }
			},
			flows: [
				{
					name: "TeamMemberFlow",
					scenes: [
						{
							name: "TeamMemberForm",
							matchConditions: [
								{ key: "model", mustEqual: cdmName },
								{ key: "instance", isSet: true }
							],
							sceneChange: {
								onEnter: [
									{
										type: "VIEW_ADD",
										name: "RelationshipFormEngine",
										models: [{ modelType: "form", name: formName }]
									}
								]
							}
						}
					]
				}
			]
		} as unknown as ApplicationModel.Module;

		const hideTeamLinkDependency = {
			masterField: "field_79cac",
			masterFieldPath: [{ elementName: "Controls" }, { elementName: "HideTeamLink" }],
			case: [{ masterValue: "true", masterValueTyped: true, notRelevant: true }]
		};

		interface CreateParams {
			readonly teamName: string | null;
			readonly hideTeamLink: boolean | null;
		}

		function createCdd({ teamName, hideTeamLink }: CreateParams): Document {
			return {
				Member: { FirstName: "Ada", LastName: "Lovelace" },
				TeamMember: [
					{
						Team: { TeamName: teamName, Location: "Munich" },
						t_docRef: teamDocRef,
						id: teamDocRef,
						modelId: "Team-document",
						"meta-link-id": linkId
					}
				],
				Controls: { HideTeamLink: hideTeamLink }
			};
		}

		/** The dependency sits on a required field nested inside the related document. */
		function createNestedFieldModels(): Models {
			const { fieldConfiguration, groupConfiguration } = models.formModel.content;

			return replaceConfiguration(
				{
					...fieldConfiguration,
					fieldMap: {
						"/TeamMember/Team/TeamName": {
							elementRef: "include_e7bcc_field_c9ad3",
							elementPath: [{ elementName: "TeamMember" }, { elementName: "Team" }, { elementName: "TeamName" }],
							dependentField: hideTeamLinkDependency
						}
					} as unknown as typeof fieldConfiguration.fieldMap
				},
				{ ...groupConfiguration, group: [], groupMap: {} }
			);
		}

		function createRelationshipGroupModels(): Models {
			const { fieldConfiguration, groupConfiguration } = models.formModel.content;
			const relationshipGroup = {
				groupRef: "group_70408",
				groupPath: [{ elementName: "TeamMember" }],
				dependentGroup: hideTeamLinkDependency
			};

			return replaceConfiguration(fieldConfiguration, {
				...groupConfiguration,
				group: [relationshipGroup],
				groupMap: { "/TeamMember": relationshipGroup }
			});
		}

		function replaceConfiguration(
			fieldConfiguration: FormModel["content"]["fieldConfiguration"],
			groupConfiguration: FormModel["content"]["groupConfiguration"]
		): Models {
			return {
				...models,
				formModel: {
					...models.formModel,
					content: { ...models.formModel.content, fieldConfiguration, groupConfiguration }
				}
			} as unknown as Models;
		}

		function createStore(cdd: Document, testModels: Models, middlewares: Middleware[] = []): MockStore {
			const descriptor = { model: cdmName, instance: "cdd/1" };
			const dataHolder = createDataHolder({
				descriptor,
				dirty: false,
				data: {
					cddState: { ...newCddState(memberDocRef, cdm), cachedCdd: { cdd } },
					documentGraph: { documents: { byDocRef: {} }, links: { byId: {}, linkIdsByDocId: {} } },
					changeLog: { changes: [], changeCounter: 0 }
				},
				slices: { uiState: createUIState({ screenLocation: [{ path: [], locationPath: [] }] }) }
			});

			return createGeneralStore({
				middlewares: [
					cddFormEngineMiddlewareAdapterFactory([...middlewares, ...createEngineMiddlewares()]) as Middleware
				],
				models: [testModels.documentModel, testModels.formModel],
				modules: [teamMemberModule],
				activities: [createActivity({ id: activityId, descriptor, dataHolders: [dataHolder] })]
			});
		}

		function validateFull(cdd: Document, testModels: Models = models): MockStore {
			const store = createStore(cdd, testModels);

			store.dispatch(FormEngineActions.command({ activityId, engineEvent: Commands.validateFull() }));

			return store;
		}

		function selectMandatoryFieldPaths(store: MockStore): string[] {
			return store
				.getActions()
				.filter(FormEngineActions.command.match)
				.map((action) => action.payload.engineEvent)
				.filter(Commands.setMessageState.match)
				.flatMap((event) => Object.entries(event.payload.messages))
				.filter(([, message]) =>
					message?.validationMessages?.some((validationMessage) => validationMessage.errorCode === "mandatoryField")
				)
				.map(([path]) => path);
		}

		/** Records the document each given command sees, whatever the engine state selection hands out. */
		function createDocumentSpy(seenDocuments: Record<string, unknown>): Middleware {
			return (api) => (next) => (action) => {
				if (Commands.validateFull.match(action) || Commands.setReadonly.match(action)) {
					seenDocuments[action.type] = (api.getState() as EngineState).data.document;
				}

				return next(action);
			};
		}

		function createCdmData(cdd: Document): CdmData {
			const documentGraph: DocumentGraph = {
				documents: {
					byDocRef: {
						"cddDocument/0": {
							docRef: "cddDocument/0",
							documentModelName: cdmName,
							document: { Controls: { HideTeamLink: true } },
							loadingState: "loaded"
						},
						[memberDocRef]: {
							docRef: memberDocRef,
							documentModelName: "Member-document",
							document: { Member: { FirstName: "Ada", LastName: "Lovelace" } },
							loadingState: "loaded"
						},
						[teamDocRef]: {
							docRef: teamDocRef,
							documentModelName: "Team-document",
							document: { Team: { TeamName: "Compiler", Location: "Munich" } },
							loadingState: "loaded"
						}
					}
				},
				links: {
					byId: {
						[linkId]: {
							linkRef: {
								id: linkId,
								linkDescriptor: {
									relationshipModel: "TeamMember",
									entities: [
										{ role: "member", docRef: memberDocRef },
										{ role: "team", docRef: teamDocRef }
									]
								}
							},
							rank: 1,
							linkDocRef: null
						}
					},
					linkIdsByDocId: { [memberDocRef]: [linkId], [teamDocRef]: [linkId] }
				}
			};

			return {
				documentGraph,
				changeLog: { changes: [], changeCounter: 1 },
				cddState: { cdm, pendingUsages: [], rootDocRef: memberDocRef, cachedCdd: { cdd } }
			};
		}

		function save(testModels: Models) {
			const cdd = createCdd({ teamName: "Compiler", hideTeamLink: true });
			const initial = createCdmData(cdd);
			const result = filterCdmDataByRelevance(initial, testModels, documentModels, MOCK_MODEL_GRAPH);

			return { initial, result };
		}

		function selectTeamDocument(cdmData: CdmData): unknown {
			const teamDocument = cdmData.documentGraph.documents.byDocRef[teamDocRef];

			return teamDocument?.loadingState === "loaded" ? teamDocument.document : undefined;
		}

		describe("given the link to the team is relevant", () => {
			test.each([false, null])(
				"reports the mandatory team name of a linked team without a name when hideTeamLink is %s",
				(hideTeamLink) => {
					const store = validateFull(createCdd({ teamName: null, hideTeamLink }));

					expect(selectMandatoryFieldPaths(store)).toContain(teamNamePath);
				}
			);
		});

		describe.each([
			["the related document element is not relevant", () => models],
			["the relationship group is not relevant", createRelationshipGroupModels]
		])("given %s", (_, createModels) => {
			test.each([
				["a team name", "Compiler"],
				["no team name", null]
			])("reports no mandatory team name error for a linked team with %s", (_label, teamName) => {
				const store = validateFull(createCdd({ teamName, hideTeamLink: true }), createModels());

				expect(selectMandatoryFieldPaths(store)).not.toContain(teamNamePath);
			});
		});

		describe("given a dependency on the team name nested inside the related document is triggered", () => {
			test("reports no mandatory team name error for a linked team with a name", () => {
				const store = validateFull(createCdd({ teamName: "Compiler", hideTeamLink: true }), createNestedFieldModels());

				expect(selectMandatoryFieldPaths(store)).not.toContain(teamNamePath);
			});

			test("still reports the mandatory team name of a linked team without a name, as the save keeps the link", () => {
				const store = validateFull(createCdd({ teamName: null, hideTeamLink: true }), createNestedFieldModels());

				expect(selectMandatoryFieldPaths(store)).toContain(teamNamePath);
			});
		});

		test("narrows only the full validation, other commands see the complete document", () => {
			const seenDocuments: Record<string, unknown> = {};
			const store = createStore(createCdd({ teamName: null, hideTeamLink: true }), models, [
				createDocumentSpy(seenDocuments)
			]);

			store.dispatch(FormEngineActions.command({ activityId, engineEvent: Commands.validateFull() }));
			store.dispatch(FormEngineActions.command({ activityId, engineEvent: Commands.setReadonly(true) }));

			expect(seenDocuments[Commands.validateFull().type]).toHaveProperty("TeamMember", []);
			expect(seenDocuments[Commands.setReadonly(true).type]).toHaveProperty("TeamMember[0].Team.TeamName", null);
		});

		describe("saving the cdd", () => {
			test.each([
				["the related document element", models],
				["the relationship group", createRelationshipGroupModels()]
			])("unlinks the team and keeps its values when %s is not relevant", (_, testModels) => {
				const { initial, result } = save(testModels);

				expect(result.documentGraph.links.byId[linkId]).toBeUndefined();
				expect(result.changeLog.changes).toContainEqual(expect.objectContaining({ kind: "linkDeleted", linkId }));
				expect(selectTeamDocument(result)).toEqual(selectTeamDocument(initial));
				expect(selectTeamDocument(result)).toEqual({ Team: { TeamName: "Compiler", Location: "Munich" } });
				expect(result.cddState.cachedCdd?.cdd).not.toHaveProperty("TeamMember");
			});

			test("keeps the link and the team values when a field nested inside the team is not relevant", () => {
				const { initial, result } = save(createNestedFieldModels());

				expect(result.documentGraph.links.byId[linkId]).toBeDefined();
				expect(selectTeamDocument(result)).toEqual(selectTeamDocument(initial));
				expect(result.cddState.cachedCdd?.cdd).toHaveProperty("TeamMember[0].Team.TeamName", "Compiler");
			});
		});
	});
});
