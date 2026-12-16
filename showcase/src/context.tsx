// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as React from "react";

import { createContext, useContextSelector } from "use-context-selector";

import {
	Locale,
	defaultDataFormats,
	defaultValueConversion,
	defaultLocalizerFactory
} from "@com.mgmtp.a12.utils/utils-localization";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import { getBaseTheme, type Container, type BaseThemeConfig } from "@com.mgmtp.a12.widgets/widgets-core";

import { SHOWCASE_RESOURCES } from "./config/resources.js";

const LOCALES: Locale[] = [
	{ language: "en", country: "US" },
	{ language: "de", country: "DE" },
	{ language: "fr", country: "FR" }
];

const EN_LOCALE = "en_US";

export const THEMES: { [key: string]: BaseThemeConfig } = {
	Base: getBaseTheme(),
	"Base Flat": getBaseTheme({ spacing: { base: 16 } })
};

export const LOCALE_KEY = "locale";
export const THEME_KEY = "theme";

namespace ShowcaseContext {
	export interface Type {
		locales: Locale[];
		setLocale(locale: Locale): void;
		theme: string;
		setTheme(theme: string): void;
		enableDnd: boolean;
		setEnableDnd(dndConfiguration: boolean): void;
	}
}

const ShowcaseContext = createContext<ShowcaseContext.Type>({
	locales: [],
	setLocale: () => {},
	theme: "Base",
	setTheme: () => {},
	enableDnd: true,
	setEnableDnd: () => {}
});
ShowcaseContext.displayName = "ShowcaseContext";

export const ShowcaseContextProvider: React.FC<Container> = ({ children }) => {
	const [locale, setLocale] = React.useState<Locale>(
		Locale.fromString(localStorage.getItem(LOCALE_KEY) ?? EN_LOCALE) as Locale
	);
	const storedTheme = localStorage.getItem(THEME_KEY) ?? Object.keys(THEMES)[0];
	const [theme, setTheme] = React.useState(
		Object.keys(THEMES).includes(storedTheme) ? storedTheme : Object.keys(THEMES)[0]
	);

	const localizerContextValue = React.useMemo(() => {
		const dataFormats = defaultDataFormats(locale);
		const conversion = defaultValueConversion(dataFormats);

		return {
			locale,
			dataFormats,
			conversion,
			localizer: defaultLocalizerFactory({
				locale,
				conversion,
				dataFormats,
				translationSource: SHOWCASE_RESOURCES
			})
		};
	}, [locale]);

	const [enableDnd, setEnableDnd] = React.useState<boolean>(true);

	const showcaseContextValue: ShowcaseContext.Type = React.useMemo(() => {
		return {
			locales: LOCALES,
			setLocale,
			theme,
			setTheme,
			enableDnd,
			setEnableDnd
		};
	}, [enableDnd, theme]);

	return (
		<ShowcaseContext.Provider value={showcaseContextValue}>
			<LocalizerContext.Provider value={localizerContextValue}>{children}</LocalizerContext.Provider>
		</ShowcaseContext.Provider>
	);
};

export function useShowcaseContext<T>(selector: (value: ShowcaseContext.Type) => T): T {
	return useContextSelector(ShowcaseContext, selector);
}
