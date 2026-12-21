// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as React from "react";
import { useSelector } from "react-redux";

import { FrameViews, Model } from "@com.mgmtp.a12.client/client-core";
import { Locale } from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react/lib/main/index.js";
import { HeaderTrigger, GlobalMessageBox, Icon, List, PopUpMenu } from "@com.mgmtp.a12.widgets/widgets-core";

import { LOCALE_KEY, THEME_KEY, THEMES, useShowcaseContext } from "../context.js";
import { MainMenu } from "../main-menu.js";

declare const __VERSION__: string;
const version = typeof __VERSION__ !== "undefined" ? __VERSION__ : "Unknown version";

export const ApplicationFrameLayout: React.FC<FrameViews.LayoutProps> = (props) => {
	const locales = useShowcaseContext((context) => context.locales);

	const settingItem: FrameViews.HeaderItemProps = {
		orientation: "rightSlots-left",
		item: (
			<PopUpMenu
				triggerElement={
					<HeaderTrigger>
						<Icon>info</Icon>
						<span>{version}</span>
						<Icon>arrow_drop_down</Icon>
					</HeaderTrigger>
				}>
				<List>
					<List.SubHeader fill>Locale</List.SubHeader>
					{locales.map((item) => (
						<LocaleItem locale={item} key={Locale.toString(item)} />
					))}
					<List.SubHeader fill>Theme</List.SubHeader>
					{Object.keys(THEMES).map((item) => (
						<ThemeItem key={item} theme={item} />
					))}
				</List>
			</PopUpMenu>
		)
	};

	const errors = useSelector(ModelSlice.selectErrors());
	const errorModels = React.useMemo(() => errors?.map((error) => error.name).join(", "), [errors]);

	React.useEffect(() => {
		if (errors) {
			// eslint-disable-next-line no-console
			console.error(errors);
		}
	}, [errors]);

	return (
		<FrameViews.ApplicationFrameLayout
			{...props}
			mainMenuComponent={MainMenu}
			additionalHeaderItems={[settingItem]}
			globalMessageBox={
				errors && <GlobalMessageBox variant="error" content={`Invalid models found: ${errorModels}.`} />
			}
		/>
	);
};

const LocaleItem: React.FC<{ locale: Locale }> = ({ locale }) => {
	const { locale: currentLocale } = React.useContext(LocalizerContext);
	const setLocale = useShowcaseContext((context) => context.setLocale);

	const isCurrentLocale = React.useMemo(() => {
		return Locale.toString(locale) === Locale.toString(currentLocale);
	}, [currentLocale, locale]);

	const onClick = React.useCallback(() => {
		setLocale(locale);
		localStorage.setItem(LOCALE_KEY, Locale.toString(locale));
	}, [locale, setLocale]);

	return (
		<List.Item
			text={Locale.toString(locale)}
			meta={isCurrentLocale ? <Icon>check</Icon> : undefined}
			onClick={onClick}
		/>
	);
};

const ThemeItem: React.FC<{
	theme: string;
}> = React.memo(({ theme }) => {
	const currentTheme = useShowcaseContext((context) => context.theme);
	const setTheme = useShowcaseContext((context) => context.setTheme);
	const handleClick = React.useCallback(() => {
		setTheme(theme);
		localStorage.setItem(THEME_KEY, theme);
	}, [setTheme, theme]);
	return (
		<List.Item text={theme} onClick={handleClick} meta={currentTheme === theme ? <Icon>check</Icon> : undefined} />
	);
});

interface ModelSlice {
	models: ModelSlice.ModelMap;
}

export namespace ModelSlice {
	export function isInstance(slice: unknown): slice is ModelSlice {
		if (typeof slice !== "object" || slice === null) {
			return false;
		}
		return "models" in slice && ModelMap.isInstance(slice.models);
	}

	export interface ModelMap {
		readonly [id: string]: Model.Error | unknown | undefined;
	}

	export namespace ModelMap {
		export function isInstance(map: unknown): map is ModelMap {
			return typeof map === "object";
		}
	}

	export const selectErrors = () => {
		return (state: object) => {
			if (!("models" in state) || !ModelSlice.isInstance(state.models)) {
				return undefined;
			}
			const modelMap = state.models.models;
			const result = Object.entries(modelMap)
				.filter(([, details]) => {
					return Model.Error.isInstance(details);
				})
				.map(([model, details]) => {
					if (!Model.Error.isInstance(details)) {
						throw new Error("Invalid model error, expect an error.");
					}
					return { name: model, message: details.message };
				});

			if (result.length === 0) {
				return undefined;
			}
			return result;
		};
	};
}
