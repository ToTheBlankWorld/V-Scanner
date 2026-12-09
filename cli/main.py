#!/usr/bin/env python3
"""
V Scanner - Main Interactive CLI
Automatically detects connected devices and provides an interactive menu
GEMINI-Style beautiful terminal UI with automated ADB setup
"""

import os
import sys
import subprocess
import json
import time
from typing import Optional
from rich.console import Console
from rich.table import Table
from rich.panel import Panel
from rich import box

from scanner import ADBInterface, VulnerabilityScanner
from report_generator import ReportGenerator
from adb_setup import get_adb_path, load_adb_config, save_adb_config, check_adb_valid
from ui_styles import (
    print_gradient_banner, print_startup_animation, print_main_menu,
    print_device_selector_animation, print_success_message, print_error_message,
    print_warning_message, print_info_message, print_footer, print_scan_complete_animation
)
from dependency_checker import check_all_dependencies
from auto_setup import check_and_setup
from digital_forensics import show_forensics_menu

console = Console()

# Store ADB path globally (single definition — R-02 duplicate removed).
ADB_PATH = None


def find_adb() -> Optional[str]:
    """
    Find or setup ADB executable.
    Uses automatic setup from adb_setup module.
    """
    global ADB_PATH
    
    # Try to load saved config first
    saved_path = load_adb_config()
    if saved_path:
        console.print(f"[green]✓ Using saved ADB configuration[/green]")
        ADB_PATH = saved_path
        return saved_path
    
    # Use automated setup
    from adb_setup import get_adb_path as automated_get_adb
    adb_path = automated_get_adb()
    
    if adb_path:
        ADB_PATH = adb_path
        return adb_path
    
    console.print("[red]✗ Failed to setup ADB[/red]")
    return None


def get_adb_interface(device: str = None) -> ADBInterface:
    """Get ADBInterface with configured ADB path."""
    adb = ADBInterface(device)
    if ADB_PATH:
        adb.adb_cmd = [ADB_PATH]
        if device:
            adb.adb_cmd.extend(["-s", device])
    return adb


def get_available_devices() -> list:
    """Get list of all connected ADB devices."""
    try:
        adb = get_adb_interface()
        stdout, stderr, code = adb._run_cmd(["devices"])
        
        if code != 0 or "not found" in stderr.lower():
            return []
        
        devices = []
        lines = stdout.strip().split('\n')[1:]  # Skip header
        
        for line in lines:
            if not line.strip():
                continue
            parts = line.split()
            if len(parts) >= 2 and parts[1] == "device":
                devices.append(parts[0])
        
        return devices
    except Exception as e:
        console.print(f"[red]Error getting devices: {e}[/red]")
        return []






def select_device() -> Optional[str]:
    """Display available devices and let user select one."""
    devices = get_available_devices()
    
    if not devices:
        print_error_message(
            "❌ No Devices Found",
            "Please ensure:\n"
            "• USB debugging is enabled on your device\n"
            "• Device is connected via USB cable\n"
            "• Tap 'Allow' when prompted on device\n"
            "• ADB is properly configured"
        )
        
        console.print("[yellow]Would you like to reconfigure ADB path?[/yellow]")
        console.print("[1] Yes, reconfigure ADB")
        console.print("[2] No, go back to menu")
        choice = console.input("\n[bold]Select: [/bold]")
        
        if choice == "1":
            find_adb()
            # Try again
            return select_device()
        
        return None
    
    if len(devices) == 1:
        console.print(f"[green]✓ Device found: {devices[0]}[/green]")
        return devices[0]
    
    # Multiple devices - show animated selection
    print_device_selector_animation(devices)
    
    while True:
        try:
            choice = int(console.input("\n[bold #C9962E]Select device (enter number): [/bold #C9962E]"))
            if 1 <= choice <= len(devices):
                return devices[choice - 1]
            else:
                console.print("[red]❌ Invalid selection![/red]")
        except ValueError:
            console.print("[red]❌ Please enter a valid number[/red]")


def display_device_info(device: str):
    """Display information about the selected device."""
    adb = get_adb_interface(device)
    info = adb.get_device_info()
    
    console.print(Panel(
        f"[bold]Device ID:[/bold] {device}\n"
        f"[bold]Manufacturer:[/bold] {info.get('manufacturer', 'Unknown')}\n"
        f"[bold]Model:[/bold] {info.get('model', 'Unknown')}\n"
        f"[bold]Android Version:[/bold] {info.get('android_version', 'Unknown')}\n"
        f"[bold]SDK Level:[/bold] {info.get('sdk_version', 'Unknown')}\n"
        f"[bold]Security Patch:[/bold] {info.get('security_patch', 'Unknown')}",
        title="📱 Device Information",
        border_style="#C9962E"
    ))


def list_apps_menu(device: str):
    """Menu to list installed apps."""
    adb = get_adb_interface(device)
    
    console.print("\n[bold]Include system apps?[/bold]")
    console.print("[1] No (third-party apps only)")
    console.print("[2] Yes (all apps)")
    
    while True:
        choice = console.input("\n[bold]Select (1 or 2): [/bold]")
        if choice in ["1", "2"]:
            include_system = choice == "2"
            break
        console.print("[red]Invalid choice[/red]")
    
    console.print("\n[#C9962E]📲 Fetching installed apps...[/#C9962E]\n")
    
    packages = adb.list_packages(include_system)
    
    if not packages:
        console.print("[yellow]No apps found[/yellow]")
        return
    
    table = Table(title="Installed Applications", box=box.ROUNDED)
    table.add_column("#", style="dim", width=4)
    table.add_column("Package Name", style="#C9962E")
    table.add_column("App Name", style="green")
    
    for i, pkg in enumerate(packages, 1):
        app_name = adb.get_app_label(pkg)
        table.add_row(str(i), pkg, app_name)
    
    console.print(table)
    console.print(f"\n[bold #C9962E]Total: {len(packages)} apps[/bold #C9962E]")




def analyze_app_menu(device: str):
    """Menu to analyze a specific app."""
    adb = get_adb_interface(device)
    
    package = console.input("[bold]Enter package name to analyze: [/bold]")
    
    if not package.strip():
        console.print("[red]No package specified[/red]")
        return
    
    console.print("\n[yellow]Enable deep APK analysis? (slower)[/yellow]")
    console.print("[1] No (quick analysis)")
    console.print("[2] Yes (search for URLs and hardcoded values)")
    
    while True:
        choice = console.input("\n[bold]Select (1 or 2): [/bold]")
        if choice in ["1", "2"]:
            deep_scan = choice == "2"
            break
        console.print("[red]Invalid choice[/red]")
    
    console.print(f"\n[#C9962E]🔍 Analyzing {package}...[/#C9962E]\n")
    
    scanner = VulnerabilityScanner(adb)
    report = scanner.scan_app(package, deep_scan)
    
    if not report:
        console.print(f"[red]❌ Could not analyze {package}. Is it installed?[/red]")
        return
    
    # Display results
    _display_app_report(report)


def full_scan_menu(device: str):
    """Menu to perform full device scan."""
    console.print("\n[bold #C9962E]Configure scan options:[/bold #C9962E]\n")
    
    # System apps
    console.print("[1] Include system apps?")
    console.print("  [a] No (third-party only)")
    console.print("  [b] Yes (all apps)")
    while True:
        choice = console.input("[bold]Select (a or b): [/bold]")
        if choice in ["a", "b"]:
            include_system = choice == "b"
            break
        console.print("[red]Invalid choice[/red]")
    
    # Deep scan
    console.print("\n[2] Deep APK analysis?")
    console.print("  [a] No (faster)")
    console.print("  [b] Yes (finds URLs, slower)")
    while True:
        choice = console.input("[bold]Select (a or b): [/bold]")
        if choice in ["a", "b"]:
            deep_scan = choice == "b"
            break
        console.print("[red]Invalid choice[/red]")
    
    # Report format
    console.print("\n[3] Report format?")
    console.print("  [1] Console (display only)")
    console.print("  [2] HTML (interactive webpage)")
    console.print("  [3] JSON (for automation)")
    console.print("  [4] Text (plain text)")
    console.print("  [5] All formats")
    while True:
        choice = console.input("[bold]Select (1-5): [/bold]")
        if choice in ["1", "2", "3", "4", "5"]:
            format_choice = choice
            break
        console.print("[red]Invalid choice[/red]")
    
    format_map = {
        "1": "console",
        "2": "html",
        "3": "json",
        "4": "text",
        "5": "all"
    }
    output_format = format_map[format_choice]
    
    # Output directory
    output_dir = None
    if output_format != "console":
        output_dir = console.input("[bold]Output directory (default: ./reports): [/bold]") or "./reports"
    
    # Start scan
    console.print(f"\n[bold #C9962E]🔒 Starting Security Scan...[/bold #C9962E]")
    if deep_scan:
        console.print("[yellow]Deep scan enabled - this may take longer[/yellow]")
    if include_system:
        console.print("[yellow]Including system apps[/yellow]")
    console.print()
    
    adb = get_adb_interface(device)
    scanner = VulnerabilityScanner(adb, include_system)
    
    results = scanner.scan_all_apps(deep_scan)
    full_report = scanner.get_full_report()
    
    # Display summary
    _display_scan_summary(full_report)
    
    # Generate reports
    if output_format != "console":
        os.makedirs(output_dir, exist_ok=True)
        generator = ReportGenerator(output_dir)
        
        console.print(f"\n[bold #C9962E]📄 Generating reports in {output_dir}...[/bold #C9962E]\n")
        
        if output_format == "all":
            try:
                files = generator.generate_all(full_report)
                for fmt, path in files.items():
                    console.print(f"  ✓ {fmt.upper()}: {path}")
                console.print(f"\n[green]✓ Reports saved to {output_dir}[/green]")
            except Exception as e:
                console.print(f"[red]Error generating reports: {e}[/red]")
        elif output_format == "html":
            try:
                path = generator.generate_html(full_report)
                console.print(f"  ✓ HTML: {path}")
                console.print(f"\n[green]✓ Report saved[/green]")
            except Exception as e:
                console.print(f"[red]Error: {e}[/red]")
        elif output_format == "json":
            try:
                path = generator.generate_json(full_report)
                console.print(f"  ✓ JSON: {path}")
                console.print(f"\n[green]✓ Report saved[/green]")
            except Exception as e:
                console.print(f"[red]Error: {e}[/red]")
        elif output_format == "text":
            try:
                path = generator.generate_text(full_report)
                console.print(f"  ✓ Text: {path}")
                console.print(f"\n[green]✓ Report saved[/green]")
            except Exception as e:
                console.print(f"[red]Error: {e}[/red]")
    
    # Show high-risk apps
    if output_format == "console":
        _display_high_risk_apps(full_report)


def demo_mode():
    """Run demo with sample data."""
    console.print(Panel(
        "[bold #C9962E]📱 V Scanner - Demo Mode[/bold #C9962E]\n\n"
        "This demonstrates the scanner output using sample data.\n"
        "Connect a real Android device to scan your apps.",
        title="Demo Mode"
    ))
    
    # Create sample data
    from report_generator import AppSecurityReport, RiskLevel
    
    sample_apps = [
        {
            "package_name": "com.social.app",
            "app_name": "Social Media App",
            "version": "1.2.3",
            "target_sdk": 31,
            "dangerous_perms": ["CAMERA", "RECORD_AUDIO", "ACCESS_FINE_LOCATION"],
            "risk": RiskLevel.MEDIUM
        },
        {
            "package_name": "com.flashlight.free",
            "app_name": "Flashlight Pro",
            "version": "2.1.0",
            "target_sdk": 28,
            "dangerous_perms": ["CAMERA", "ACCESS_FINE_LOCATION", "READ_CONTACTS", "RECORD_AUDIO"],
            "risk": RiskLevel.HIGH
        },
        {
            "package_name": "com.game.casual",
            "app_name": "Casual Game",
            "version": "3.0.1",
            "target_sdk": 33,
            "dangerous_perms": [],
            "risk": RiskLevel.LOW
        }
    ]
    
    console.print("\n[#C9962E]Sample apps analyzed:[/#C9962E]\n")
    table = Table(box=box.ROUNDED)
    table.add_column("App", style="#C9962E")
    table.add_column("SDK", style="green")
    table.add_column("Risk", style="yellow")
    
    for app in sample_apps:
        risk_color = {
            RiskLevel.LOW: "green",
            RiskLevel.MEDIUM: "yellow",
            RiskLevel.HIGH: "red"
        }.get(app["risk"], "white")
        
        risk_str = f"[{risk_color}]{app['risk'].value}[/{risk_color}]"
        table.add_row(app["app_name"], str(app["target_sdk"]), risk_str)
    
    console.print(table)
    console.print("\n[green]✓ Demo complete! Connect a device to scan real apps.[/green]")


def select_app_for_admin_op(device: str):
    """Select an app from the list for admin operations with pagination."""
    adb = get_adb_interface(device)
    packages = adb.list_packages(include_system=False)
    
    if not packages:
        console.print("[yellow]No apps found.[/yellow]")
        return None
    
    page = 0
    apps_per_page = 50
    
    while True:
        start_idx = page * apps_per_page
        end_idx = start_idx + apps_per_page
        page_packages = packages[start_idx:end_idx]
        
        table = Table(title=f"Installed Applications (Page {page + 1})", box=box.ROUNDED)
        table.add_column("#", style="dim", width=4)
        table.add_column("App Name", style="green")
        table.add_column("Package Name", style="#C9962E")
        
        for i, pkg in enumerate(page_packages, start_idx + 1):
            app_name = adb.get_app_label(pkg)
            table.add_row(str(i), app_name, pkg)
        
        console.print(table)
        console.print(f"\n[bold]Total: {len(packages)} apps | Showing {start_idx + 1}-{min(end_idx, len(packages))}[/bold]")
        
        # Show pagination options
        if end_idx < len(packages):
            console.print("\n[yellow]Options:[/yellow]")
            console.print(f"[{start_idx + 1}-{min(end_idx, len(packages))}] Select app by number")
            console.print("[n] Show next 50 apps")
            if page > 0:
                console.print("[p] Show previous 50 apps")
            console.print("[q] Enter package name / or go back")
            
            user_input = console.input("\n[bold]Select option: [/bold]").strip().lower()
            
            if user_input == 'n':
                page += 1
                continue
            elif user_input == 'p' and page > 0:
                page -= 1
                continue
            elif user_input == 'q':
                package_input = console.input("Enter package name: ").strip()
                if package_input in packages:
                    return package_input
                console.print("[red]Invalid package name.[/red]")
                return None
            else:
                try:
                    choice = int(user_input)
                    if start_idx + 1 <= choice <= end_idx:
                        return page_packages[choice - start_idx - 1]
                except ValueError:
                    pass
                console.print("[red]Invalid selection.[/red]")
                return None
        else:
            # Last page - simpler options
            console.print("\n[yellow]Options:[/yellow]")
            console.print(f"[{start_idx + 1}-{len(packages)}] Select app by number")
            if page > 0:
                console.print("[p] Show previous 50 apps")
            console.print("[q] Enter package name / or go back")
            
            user_input = console.input("\n[bold]Select option: [/bold]").strip().lower()
            
            if user_input == 'p' and page > 0:
                page -= 1
                continue
            elif user_input == 'q':
                package_input = console.input("Enter package name: ").strip()
                if package_input in packages:
                    return package_input
                console.print("[red]Invalid package name.[/red]")
                return None
            else:
                try:
                    choice = int(user_input)
                    if start_idx + 1 <= choice <= len(packages):
                        return page_packages[choice - start_idx - 1]
                except ValueError:
                    pass
                console.print("[red]Invalid selection.[/red]")
                return None


def device_unlock(device: str):
    """Unlock device by detecting lock type and requesting appropriate input."""
    adb = get_adb_interface(device)
    
    console.print("\n[bold #C9962E]🔓 Device Unlock[/bold #C9962E]")
    console.print("[yellow]⚡ Waking device screen...[/yellow]")
    
    # Wake up the device
    adb.wake_up_device()
    console.print("[green]✓ Screen woke up[/green]")
    
    console.print("[yellow]🔍 Detecting device lock type...[/yellow]")
    lock_type = adb.detect_lock_type()
    
    if not lock_type:
        console.print("[yellow]⚠️ Could not auto-detect lock type. Please select your lock type:[/yellow]")
        console.print("[1] PIN (numeric)")
        console.print("[2] Pattern (dot sequence)")
        console.print("[3] Password (text)")
        console.print("[4] No lock / Go back")
        
        choice = console.input("\n[bold]Select lock type (1-4): [/bold]").strip()
        
        if choice == "1":
            lock_type = "pin"
        elif choice == "2":
            lock_type = "pattern"
        elif choice == "3":
            lock_type = "password"
        else:
            console.print("[yellow]Cancelled.[/yellow]")
            return False
    else:
        console.print(f"[green]✓ Lock Type Detected: [bold]{lock_type.upper()}[/bold][/green]")
    
    # Process unlock based on type
    if lock_type.lower() == "pin":
        console.print("\n[#C9962E]Enter PIN (numeric only):[/#C9962E]")
        pin = console.input("[bold]PIN: [/bold]").strip()
        if not pin.isdigit():
            console.print("[red]❌ Invalid PIN format. Must be numeric.[/red]")
            return False
        
        console.print("[yellow]⏳ Executing unlock sequence with detailed logging...[/yellow]\n")
        
        try:
            # Capture debug output
            import io
            import sys
            old_stdout = sys.stdout
            sys.stdout = buffer = io.StringIO()
            
            result = adb.unlock_with_pin(pin, verbose=True)
            
            # Get captured output
            output = buffer.getvalue()
            sys.stdout = old_stdout
            
            # Display captured output
            if output:
                console.print("[dim]" + output + "[/dim]")
            
            console.print("\n[green]✓ Unlock sequence completed![/green]")
            console.print("\n[#C9962E]📱 Check your device:[/#C9962E]")
            console.print("[dim]  • Does the lock screen appear?[/dim]")
            console.print("[dim]  • Is the PIN field focused?[/dim]")
            console.print("[dim]  • Did it enter the PIN?[/dim]")
            console.print("[dim]  • Is the device now unlocked?[/dim]")
            return result
        except Exception as e:
            sys.stdout = old_stdout
            console.print(f"[red]❌ Error: {str(e)}[/red]")
            return False
    
    elif lock_type.lower() == "pattern":
        console.print("\n[#C9962E]Enter pattern (dot numbers 1-9):[/#C9962E]")
        console.print("[dim]Pattern grid:[/dim]")
        console.print("[dim]1 2 3[/dim]")
        console.print("[dim]4 5 6[/dim]")
        console.print("[dim]7 8 9[/dim]")
        pattern = console.input("[bold]Pattern (e.g., 123456789): [/bold]").strip()
        if not all(c in '123456789' for c in pattern) or len(pattern) < 4:
            console.print("[red]❌ Invalid pattern. Must contain 4-9 dots (1-9).[/red]")
            return False
        
        console.print("[yellow]⏳ Executing unlock sequence with detailed logging...[/yellow]\n")
        
        try:
            # Capture debug output
            import io
            import sys
            old_stdout = sys.stdout
            sys.stdout = buffer = io.StringIO()
            
            result = adb.unlock_with_pattern(pattern, verbose=True)
            
            # Get captured output
            output = buffer.getvalue()
            sys.stdout = old_stdout
            
            # Display captured output
            if output:
                console.print("[dim]" + output + "[/dim]")
            
            console.print("\n[green]✓ Unlock sequence completed![/green]")
            console.print("\n[#C9962E]📱 Check your device:[/#C9962E]")
            console.print("[dim]  • Does the pattern screen appear?[/dim]")
            console.print("[dim]  • Is the pattern being traced?[/dim]")
            console.print("[dim]  • Is the device now unlocked?[/dim]")
            return result
        except Exception as e:
            sys.stdout = old_stdout
            console.print(f"[red]❌ Error: {str(e)}[/red]")
            return False
    
    elif lock_type.lower() == "password":
        console.print("\n[#C9962E]Enter password:[/#C9962E]")
        import getpass
        password = getpass.getpass("[bold]Password: [/bold]")
        if not password:
            console.print("[red]❌ Password cannot be empty.[/red]")
            return False
        
        console.print("[yellow]⏳ Executing unlock sequence with detailed logging...[/yellow]\n")
        
        try:
            # Capture debug output
            import io
            import sys
            old_stdout = sys.stdout
            sys.stdout = buffer = io.StringIO()
            
            result = adb.unlock_with_password(password, verbose=True)
            
            # Get captured output
            output = buffer.getvalue()
            sys.stdout = old_stdout
            
            # Display captured output
            if output:
                console.print("[dim]" + output + "[/dim]")
            
            console.print("\n[green]✓ Unlock sequence completed![/green]")
            console.print("\n[#C9962E]📱 Check your device:[/#C9962E]")
            console.print("[dim]  • Does the lock screen appear?[/dim]")
            console.print("[dim]  • Is the password field focused?[/dim]")
            console.print("[dim]  • Did it enter the password?[/dim]")
            console.print("[dim]  • Is the device now unlocked?[/dim]")
            return result
        except Exception as e:
            sys.stdout = old_stdout
            console.print(f"[red]❌ Error: {str(e)}[/red]")
            return False
    
    else:
        console.print(f"[red]❌ Unknown lock type: {lock_type}[/red]")
        return False


def screen_share(device: str):
    """Capture and display device screen."""
    adb = get_adb_interface(device)
    
    console.print("\n[bold #C9962E]📸 Screen Mirroring[/bold #C9962E]")
    console.print("[yellow]⏳ Checking scrcpy installation...[/yellow]")
    
    try:
        # Check if scrcpy is installed
        if not adb.check_scrcpy_installed():
            console.print("\n[red]❌ scrcpy is not installed on this system.[/red]")
            console.print("\n[bold #C9962E]Installation Instructions:[/bold #C9962E]")
            console.print("[yellow]Windows (via Chocolatey):[/yellow]")
            console.print("  [#C9962E]choco install scrcpy[/#C9962E]")
            console.print("\n[yellow]Windows (via Scoop):[/yellow]")
            console.print("  [#C9962E]scoop install scrcpy[/#C9962E]")
            console.print("\n[yellow]macOS (via Homebrew):[/yellow]")
            console.print("  [#C9962E]brew install scrcpy[/#C9962E]")
            console.print("\n[yellow]Linux (Ubuntu/Debian):[/yellow]")
            console.print("  [#C9962E]sudo apt install scrcpy[/#C9962E]")
            console.print("\n[yellow]Or download from:[/yellow]")
            console.print("  [#C9962E]https://github.com/Genymobile/scrcpy/releases[/#C9962E]")
            console.print("\n[dim]After installing, restart this application.[/dim]")
            return
        
        console.print("[green]✓ scrcpy found![/green]")
        
        # Ask user if they want to turn off the physical phone screen
        console.print("\n[bold #C9962E]Screen Options:[/bold #C9962E]")
        console.print("[1] Keep phone screen ON (see on both laptop and phone)")
        console.print("[2] Turn phone screen OFF (see only on laptop, saves battery)")
        
        turn_off_screen = False
        while True:
            choice = console.input("\n[bold]Select option (1 or 2): [/bold]")
            if choice == "1":
                turn_off_screen = False
                break
            elif choice == "2":
                turn_off_screen = True
                break
            else:
                console.print("[red]Invalid choice[/red]")
        
        if turn_off_screen:
            console.print("\n[yellow]💡 The phone screen will turn off (you can still control it from laptop)[/yellow]")
        
        console.print("[yellow]⏳ Launching live screen mirroring...[/yellow]")
        
        # Start screen mirroring
        if adb.start_screen_mirroring(turn_off_screen=turn_off_screen):
            console.print("[green]✓ Screen mirroring started![/green]")
            console.print("[#C9962E]📱 Live screen is now displayed[/#C9962E]")
            console.print("[#C9962E]⌨️  You can interact with the device using your mouse and keyboard[/#C9962E]")
            if turn_off_screen:
                console.print("[dim]Tip: Physical phone screen is OFF but remains controllable[/dim]")
            console.print("[dim]Close the scrcpy window to stop mirroring[/dim]")
        else:
            console.print("[red]❌ Failed to start scrcpy. Check your device connection.[/red]")
            console.print("[dim]Ensure device has USB debugging enabled.[/dim]")
        
    except Exception as e:
        console.print(f"[red]❌ Error: {str(e)[:100]}[/red]")
        console.print("[dim]Ensure ADB connection is active and device is responding.[/dim]")


# NOTE (R-01): admin_operations_menu keeps exactly one module-level definition.
# The pre-existing duplicate copy (byte-identical, shadowed by this one) was
# removed so future edits cannot silently vanish into a dead first definition.
def admin_operations_menu(device: str):
    """Admin operations submenu."""
    while True:
        console.print("\n" + "="*50)
        console.print("[bold #C9962E]⚙️  Admin Operations[/bold #C9962E]")
        console.print("="*50 + "\n")
        
        console.print("[1] 🗑️  Uninstall App")
        console.print("[2] ▶️  Open/Launch App")
        console.print("[3] ⏹️  Force Stop App")
        console.print("[4] 🔙 Back to Main Menu")
        
        choice = console.input("\n[bold]Select option (1-4): [/bold]")
        
        if choice == '1':
            package = select_app_for_admin_op(device)
            if package:
                adb = get_adb_interface(device)
                console.print(f"\n[bold #C9962E]🗑️  Uninstalling {package}...[/bold #C9962E]")
                if adb.uninstall_app(package):
                    console.print(f"[bold green]✓ Successfully uninstalled {package}[/bold green]")
                else:
                    console.print(f"[bold red]✗ Failed to uninstall {package}[/bold red]")
        
        elif choice == '2':
            package = select_app_for_admin_op(device)
            if package:
                adb = get_adb_interface(device)
                console.print(f"\n[bold #C9962E]▶️  Opening {package}...[/bold #C9962E]")
                if adb.open_app(package):
                    console.print(f"[bold green]✓ Successfully opened {package}[/bold green]")
                else:
                    console.print(f"[bold red]✗ Failed to open {package}. Is it installed?[/bold red]")
        
        elif choice == '3':
            package = select_app_for_admin_op(device)
            if package:
                adb = get_adb_interface(device)
                console.print(f"\n[bold #C9962E]⏹️  Force stopping {package}...[/bold #C9962E]")
                if adb.force_stop_app(package):
                    console.print(f"[bold green]✓ Successfully force stopped {package}[/bold green]")
                else:
                    console.print(f"[bold red]✗ Failed to force stop {package}[/bold red]")
        
        elif choice == '4':
            break
        
        else:
            console.print("[red]Invalid option.[/red]")


def display_device_info_panel(device: str):
    """Display comprehensive device information in panels."""
    adb = get_adb_interface(device)
    
    console.print("\n[bold #C9962E]📱 Device Information[/bold #C9962E]\n")
    
    try:
        device_info = adb.get_comprehensive_device_info()
        
        console.print(Panel(
            f"[bold #C9962E]Device Details[/bold #C9962E]\n"
            f"[bold]Model:[/bold] {device_info['device_model']}\n"
            f"[bold]Manufacturer:[/bold] {device_info['manufacturer']}\n"
            f"[bold]Brand:[/bold] {device_info['brand']}\n"
            f"[bold]Board:[/bold] {device_info['board']}\n"
            f"[bold]Hardware:[/bold] {device_info['hardware']}\n"
            f"[bold]Build ID:[/bold] {device_info['build_id']}",
            title="🔧 Device Hardware",
            border_style="#C9962E"
        ))
        
        console.print(Panel(
            f"[bold]Android Version:[/bold] {device_info['android_version']}\n"
            f"[bold]API Level:[/bold] {device_info['api_level']}\n"
            f"[bold]Kernel Version:[/bold] {device_info['kernel_version']}\n"
            f"[bold]Security Patch:[/bold] {device_info['security_patch']}\n"
            f"[bold]Root Status:[/bold] {device_info['is_rooted']}",
            title="🔐 System Information",
            border_style="blue"
        ))
        
        console.print(Panel(
            f"[bold]Total RAM:[/bold] {device_info['total_ram']}\n"
            f"[bold]Available RAM:[/bold] {device_info['available_ram']}\n"
            f"[bold]Internal Storage:[/bold] {device_info['internal_storage']}\n"
            f"[bold]External Storage:[/bold] {device_info['external_storage']}",
            title="💾 Memory & Storage",
            border_style="yellow"
        ))
        
    except Exception as e:
        console.print(f"[yellow]⚠️ Some device information unavailable: {str(e)[:75]}[/yellow]")


def display_full_device_info(device: str):
    """Display complete device information including network, identifiers, etc."""
    adb = get_adb_interface(device)
    
    console.print("\n[bold #C9962E]📱 Complete Device Information[/bold #C9962E]\n")
    
    try:
        # Get basic info
        basic_info = adb.get_comprehensive_device_info()
        
        # Display Hardware
        console.print(Panel(
            f"[bold]Model:[/bold] {basic_info['device_model']}\n"
            f"[bold]Manufacturer:[/bold] {basic_info['manufacturer']}\n"
            f"[bold]Brand:[/bold] {basic_info['brand']}\n"
            f"[bold]Board:[/bold] {basic_info['board']}\n"
            f"[bold]Hardware:[/bold] {basic_info['hardware']}\n"
            f"[bold]Build ID:[/bold] {basic_info['build_id']}",
            title="🔧 Device Hardware",
            border_style="#C9962E"
        ))
        
        # Display System Info
        console.print(Panel(
            f"[bold]Android Version:[/bold] {basic_info['android_version']}\n"
            f"[bold]API Level:[/bold] {basic_info['api_level']}\n"
            f"[bold]Kernel Version:[/bold] {basic_info['kernel_version']}\n"
            f"[bold]Security Patch:[/bold] {basic_info['security_patch']}\n"
            f"[bold]Root Status:[/bold] {basic_info['is_rooted']}",
            title="🔐 System Information",
            border_style="blue"
        ))
        
        # Display Memory & Storage
        console.print(Panel(
            f"[bold]Total RAM:[/bold] {basic_info['total_ram']}\n"
            f"[bold]Available RAM:[/bold] {basic_info['available_ram']}\n"
            f"[bold]Internal Storage:[/bold] {basic_info['internal_storage']}\n"
            f"[bold]External Storage:[/bold] {basic_info['external_storage']}",
            title="💾 Memory & Storage",
            border_style="yellow"
        ))
        
        # Get full device info
        full_info = adb.get_full_device_info()
        
        # Display Network & Connectivity
        console.print(Panel(
            f"[bold]IP Address:[/bold] {full_info.get('ip_address', 'N/A')}\n"
            f"[bold]MAC Address:[/bold] {full_info.get('mac_address', 'N/A')}\n"
            f"[bold]Bluetooth Name:[/bold] {full_info.get('bluetooth_name', 'N/A')}\n"
            f"[bold]Bluetooth Address:[/bold] {full_info.get('bluetooth_address', 'N/A')}",
            title="🌐 Network & Connectivity",
            border_style="magenta"
        ))
        
        # Display Identifiers
        console.print(Panel(
            f"[bold]IMEI:[/bold] {full_info.get('imei', 'N/A')}\n"
            f"[bold]Serial Number:[/bold] {full_info.get('device_name', 'N/A')}\n"
            f"[bold]Phone Number:[/bold] {full_info.get('phone_number', 'N/A')}\n"
            f"[bold]IMSI:[/bold] {full_info.get('imsi', 'N/A')}",
            title="🔑 Device Identifiers",
            border_style="green"
        ))
        
        # Display Build & Version Info
        console.print(Panel(
            f"[bold]Build Fingerprint:[/bold] {full_info.get('build_fingerprint', 'N/A')}\n"
            f"[bold]Display ID:[/bold] {full_info.get('display_id', 'N/A')}\n"
            f"[bold]Bootloader:[/bold] {full_info.get('bootloader', 'N/A')}",
            title="🔨 Build Information",
            border_style="red"
        ))
        
        # Display Locale & Time
        console.print(Panel(
            f"[bold]Timezone:[/bold] {full_info.get('timezone', 'N/A')}\n"
            f"[bold]Locale:[/bold] {full_info.get('locale', 'N/A')}",
            title="🌍 Locale & Time",
            border_style="#C9962E"
        ))
        
        console.print("\n[dim]Press Enter to return to main menu...[/dim]")
        console.input()
        
    except Exception as e:
        console.print(f"[red]❌ Error getting device information: {str(e)[:100]}[/red]")
        console.input("[dim]Press Enter to continue...[/dim]")


def sensors_menu(device: str):
    """Sensors monitoring submenu."""
    
    # Now show the sensors menu
    while True:
        console.print("\n" + "="*50)
        console.print("[bold #C9962E]📡 Sensor Monitoring[/bold #C9962E]")
        console.print("="*50 + "\n")
        
        console.print("[1] 🔴 Live Hardware Usage")
        console.print("    (Camera, Microphone, Location, etc.)")
        console.print("[2] 📊 All Sensor Values")
        console.print("    (Accelerometer, Magnetometer, Gyroscope, etc.)")
        console.print("[3] 🔙 Back to Main Menu")
        
        choice = console.input("\n[bold]Select option (1-3): [/bold]")
        
        if choice == '1':
            display_live_sensors(device)
        
        elif choice == '2':
            display_all_sensors(device)
        
        elif choice == '3':
            break
        
        else:
            console.print("[red]Invalid option.[/red]")


def display_live_sensors(device: str):
    """Display ACTIVE hardware usage in real-time - continuously updates until user stops."""
    adb = get_adb_interface(device)
    
    console.print("\n[bold #C9962E]🔴 Live Hardware Usage Monitor[/bold #C9962E]")
    console.print("[dim #C9962E]Press Ctrl+C or type 'q' to exit | Real-time continuous monitoring[/#C9962E]\n")
    
    import time
    import os
    
    try:
        while True:
            # Clear previous output (optional - comment out if you want scrolling)
            # os.system('cls' if os.name == 'nt' else 'clear')
            
            console.print("\n[bold #C9962E]🔴 Live Hardware Usage Monitor[/bold #C9962E]")
            console.print("[dim #C9962E]Real-time detection of active hardware access...[/#C9962E]")
            console.print("[dim]Last update: " + time.strftime("%H:%M:%S") + "[/dim]\n")
            
            # Get current foreground app
            stdout, _, _ = adb._run_cmd(["shell", "dumpsys", "window", "windows"], timeout=5)
            current_app = None
            current_app_name = None
            
            if stdout:
                lines = stdout.split('\n')
                for line in lines:
                    if 'mCurrentFocus' in line or 'mFocusedApp' in line:
                        parts = line.split('/')
                        if len(parts) >= 1:
                            pkg_part = parts[0].split()[-1]
                            if '{' in pkg_part:
                                current_app = pkg_part.split('{')[-1]
                            elif ' ' in pkg_part:
                                current_app = pkg_part.split()[-1]
                            else:
                                current_app = pkg_part
                            
                            if current_app:
                                try:
                                    current_app_name = adb.get_app_label(current_app)
                                except:
                                    current_app_name = current_app
                                break
            
            # Display current foreground app
            if current_app:
                console.print(Panel(
                    f"[bold #C9962E]🎯 App in Focus: [/bold #C9962E][bold yellow]{current_app_name}[/bold yellow]\n"
                    f"[dim]({current_app})[/dim]",
                    border_style="#C9962E",
                    padding=(1, 2)
                ))
            else:
                console.print(Panel(
                    "[yellow]⚠️ Unable to determine current app[/yellow]",
                    border_style="yellow",
                    padding=(1, 1)
                ))
            
            console.print()
            
            # ===== DETECT ACTIVE CAMERA USAGE =====
            console.print("[bold magenta]📹 Camera Status[/bold magenta]")
            
            camera_apps = []
            try:
                stdout, _, _ = adb._run_cmd(["shell", "dumpsys", "camera"], timeout=5)
                if stdout:
                    lines = stdout.split('\n')
                    for line in lines:
                        line_lower = line.lower()
                        # Look for camera in use indicators
                        if any(keyword in line_lower for keyword in ['in use', 'owner', 'client', 'recording', 'preview']):
                            # Extract package name - look for com.xxx.xxx pattern
                            import re
                            matches = re.findall(r'([a-z0-9][a-z0-9\._]*[a-z0-9])', line_lower)
                            for match in matches:
                                if match.count('.') >= 2 and not any(x in match for x in ['camera', 'hal', 'api', 'v']):
                                    if match not in camera_apps and match != 'com.android':
                                        camera_apps.append(match)
            except Exception as e:
                pass
            
            # Additional check: look for camera process via ps
            if not camera_apps:
                try:
                    stdout, _, _ = adb._run_cmd(["shell", "ps", "-A"], timeout=5)
                    if stdout and 'camera' in stdout.lower():
                        lines = stdout.split('\n')
                        for line in lines:
                            if 'camera' in line.lower():
                                import re
                                matches = re.findall(r'([a-z0-9][a-z0-9\._]*camera[a-z0-9\._]*)', line.lower())
                                for match in matches:
                                    if match.count('.') >= 1:
                                        camera_apps.append(match)
                except:
                    pass
            
            # Check lsof for camera access
            if not camera_apps:
                try:
                    stdout, _, _ = adb._run_cmd(["shell", "lsof", "/dev/video*"], timeout=5)
                    if stdout:
                        lines = stdout.split('\n')
                        for line in lines:
                            import re
                            matches = re.findall(r'([a-z0-9][a-z0-9\._]*\.camera[a-z0-9]*)', line.lower())
                            for match in matches:
                                if match not in camera_apps:
                                    camera_apps.append(match)
                except:
                    pass
            
            if camera_apps:
                for pkg in camera_apps[:5]:
                    try:
                        # Clean package name
                        pkg = pkg.strip('.')
                        app_name = adb.get_app_label(pkg)
                        console.print(f"  [bold red]🔴 ACTIVE[/bold red] {app_name} [dim]({pkg})[/dim]")
                    except:
                        pass
            else:
                console.print("  [dim]⚪ No active camera usage[/dim]")
            
            console.print()
            
            # ===== DETECT ACTIVE MICROPHONE USAGE =====
            console.print("[bold magenta]🎤 Microphone Status[/bold magenta]")
            
            mic_apps = []
            try:
                stdout, _, _ = adb._run_cmd(["shell", "dumpsys", "audio"], timeout=5)
                if stdout:
                    lines = stdout.split('\n')
                    for line in lines:
                        line_lower = line.lower()
                        if any(keyword in line_lower for keyword in ['focus holder', 'mixin', 'record', 'stream in', 'active', 'recorder']):
                            # Extract package
                            import re
                            matches = re.findall(r'([a-z0-9][a-z0-9\._]*[a-z0-9](?:\.voice|\.record|\.audio)?)', line_lower)
                            for match in matches:
                                if match.count('.') >= 1 and len(match) > 5:
                                    if match not in mic_apps and not any(x in match for x in ['system', 'media', 'api']):
                                        mic_apps.append(match)
            except:
                pass
            
            if mic_apps:
                for pkg in mic_apps[:5]:
                    try:
                        pkg = pkg.strip('.')
                        app_name = adb.get_app_label(pkg)
                        console.print(f"  [bold red]🔴 ACTIVE[/bold red] {app_name} [dim]({pkg})[/dim]")
                    except:
                        pass
            else:
                console.print("  [dim]⚪ No active microphone usage[/dim]")
            
            console.print()
            
            # ===== DETECT ACTIVE GPS/LOCATION USAGE =====
            console.print("[bold magenta]📍 Location (GPS) Status[/bold magenta]")
            
            gps_apps = []
            try:
                stdout, _, _ = adb._run_cmd(["shell", "dumpsys", "location"], timeout=5)
                if stdout:
                    lines = stdout.split('\n')
                    for line in lines:
                        line_lower = line.lower()
                        if any(keyword in line_lower for keyword in ['gps', 'location', 'fix', 'request', 'active']):
                            import re
                            matches = re.findall(r'([a-z0-9][a-z0-9\._]*[a-z0-9])', line_lower)
                            for match in matches:
                                if match.count('.') >= 2 and 'location' not in match and 'gps' not in match:
                                    if match not in gps_apps:
                                        gps_apps.append(match)
            except:
                pass
            
            if gps_apps:
                for pkg in gps_apps[:5]:
                    try:
                        pkg = pkg.strip('.')
                        app_name = adb.get_app_label(pkg)
                        console.print(f"  [bold red]🔴 ACTIVE[/bold red] {app_name} [dim]({pkg})[/dim]")
                    except:
                        pass
            else:
                console.print("  [dim]⚪ No active location usage[/dim]")
            
            console.print()
            console.print("[bold #C9962E]📊 Summary[/bold #C9962E]")
            console.print(f"  Camera apps: {len(camera_apps)} active")
            console.print(f"  Mic apps: {len(mic_apps)} active")
            console.print(f"  GPS apps: {len(gps_apps)} active")
            
            if not (camera_apps or mic_apps or gps_apps):
                console.print("\n[green]✓ No suspicious hardware access detected[/green]")
            else:
                console.print("\n[yellow]⚠️ Apps are actively using hardware[/yellow]")
            
            console.print("\n[dim][Press Ctrl+C to exit][/dim]")
            
            # Wait before next update
            time.sleep(2)
    
    except KeyboardInterrupt:
        console.print("\n\n[bold #C9962E]✓ Monitoring stopped[/bold #C9962E]")
    except Exception as e:
        console.print(f"[red]❌ Error: {str(e)[:100]}[/red]")
        console.print("[dim]Ensure ADB connection is active.[/dim]")



def display_all_sensors(device: str):
    """Display all sensor values like CPU-Z (Accelerometer, Magnetometer, Gyroscope, etc)."""
    adb = get_adb_interface(device)
    
    console.print("\n[bold #C9962E]📊 All Sensor Values (CPU-Z Style)[/bold #C9962E]\n")
    
    try:
        sensor_values = adb.get_sensor_values_live()
        
        if not sensor_values:
            console.print("[yellow]⚠️ No sensor data available[/yellow]")
            console.print("[dim]Try moving the device to trigger sensor readings[/dim]")
            return
        
        console.print(f"[bold #C9962E]Found {len(sensor_values)} sensors[/bold #C9962E]\n")
        
        # Display sensors in organized table format
        table = Table(box=box.ROUNDED, border_style="#C9962E")
        table.add_column("Sensor Type", style="magenta", width=30)
        table.add_column("Values", style="green")
        
        for sensor_name, values in sensor_values.items():
            if values:  # Only show if has values
                value_str = '\n'.join(values[:3]) if values else "No data"
                table.add_row(sensor_name, value_str)
        
        console.print(table)
        
        console.print("\n[dim #C9962E]Note: Sensor values are continuously read from device.[/#C9962E]")
        console.print("[dim #C9962E]Move your device to see accelerometer, gyroscope, and magnetometer updates.[/#C9962E]")
    
    except Exception as e:
        console.print(f"[red]❌ Error getting sensor values: {str(e)[:100]}[/red]")
        console.print("[dim]Ensure ADB connection is active and device has sensors.[/dim]")


def doctor_mode():
    """Menu 12 — report-only environment check via the shared engine.

    Same Doctor the desktop/TUI show: installed packages, tool states
    and notes. Nothing is installed or downloaded here (the legacy
    startup auto-install path is deliberately not reused)."""
    try:
        from vscanner.core.models import model_to_dict
        from vscanner.services.doctor import collect_dependency_report

        report = model_to_dict(collect_dependency_report())
    except Exception as exc:
        console.print(Panel(
            f"[#E06C5B]Doctor could not run: {exc}[/#E06C5B]\n"
            "[dim]Open Settings (9) to check the ADB path, then retry.[/dim]",
            title="Doctor", border_style="#E06C5B", box=box.ROUNDED,
        ))
        return

    console.print(Panel(
        f"[bold]Python:[/bold] {report.get('python_version', 'unknown')}\n"
        "[dim]Report-only — nothing was installed or downloaded.[/dim]",
        title="[bold #C9962E]Doctor[/bold #C9962E]",
        border_style="#C9962E", box=box.ROUNDED,
    ))

    pkg_table = Table(title="Python packages", box=box.ROUNDED)
    pkg_table.add_column("Package", style="#E8E2D5")
    pkg_table.add_column("Status")
    for pkg in report.get("packages", []) or []:
        if isinstance(pkg, dict):
            installed = bool(pkg.get("installed"))
            name = pkg.get("name", "unknown")
        else:
            installed, name = False, str(pkg)
        pkg_table.add_row(
            name,
            "[#6FA876]✓ installed[/#6FA876]" if installed else "[#E06C5B]✗ missing[/#E06C5B]",
        )
    console.print(pkg_table)

    tool_table = Table(title="External tools", box=box.ROUNDED)
    tool_table.add_column("Tool", style="#E8E2D5")
    tool_table.add_column("State")
    tool_table.add_column("Version")
    for tool in report.get("tools", []) or []:
        if isinstance(tool, dict):
            state = str(tool.get("state", "unknown"))
            version = str(tool.get("version") or "unknown")
            name = str(tool.get("tool", "unknown"))
        else:
            state, version, name = "unknown", "unknown", str(tool)
        tool_table.add_row(name, state, version)
    console.print(tool_table)

    notes = report.get("notes", []) or []
    if notes:
        console.print(Panel(
            "\n".join(f"· {note}" for note in notes),
            title="Notes", border_style="#A79B86", box=box.ROUNDED,
        ))
    console.input("[dim]Press Enter to continue...[/dim]")


def main_menu():
    """Display main interactive menu."""
    while True:
        print_main_menu()

        choice = console.input("[bold #C9962E]Select option (1-13): [/bold #C9962E]")

        if choice == "1":
            return "list"

        elif choice == "2":
            return "analyze"

        elif choice == "3":
            return "scan"

        elif choice == "4":
            return "admin"

        elif choice == "5":
            return "sensors"

        elif choice == "6":
            return "full_device_info"

        elif choice == "7":
            demo_mode()

        elif choice == "8":
            return "change_device"

        elif choice == "9":
            console.print("\n[#C9962E]Reconfiguring ADB path...[/#C9962E]")
            from adb_setup import interactive_adb_setup
            interactive_adb_setup()

        elif choice == "10":
            return "screen_share"

        elif choice == "11":
            return "forensics"

        elif choice == "12":
            doctor_mode()

        elif choice == "13":
            print_footer()
            sys.exit(0)

        else:
            console.print("[red]❌ Invalid choice. Please select 1-13.[/red]")
            console.input("[dim]Press Enter to continue...[/dim]")


def _display_app_report(report):
    """Display a single app security report."""
    console.print(Panel(
        f"[bold #C9962E]📊 Security Analysis: {report.app_name}[/bold #C9962E]",
        border_style="#C9962E"
    ))
    
    console.print(f"\n[bold]Package:[/bold] {report.package_name}")
    console.print(f"[bold]Version:[/bold] {report.version_name} (Code: {report.version_code})")
    console.print(f"[bold]Target SDK:[/bold] {report.target_sdk}")
    console.print(f"[bold]Min SDK:[/bold] {report.min_sdk}")
    
    # Permissions
    if report.dangerous_permissions:
        console.print(f"\n[bold red]🔴 DANGEROUS PERMISSIONS ({len(report.dangerous_permissions)}):[/bold red]")
        for perm in report.dangerous_permissions:
            if isinstance(perm, dict):
                console.print(f"  • {perm.get('permission', 'Unknown')} - {perm.get('description', '')}")
            else:
                # It's an object with attributes
                try:
                    console.print(f"  • {perm.permission} - {perm.description}")
                except AttributeError:
                    console.print(f"  • {str(perm)}")
    else:
        console.print("\n[bold green]✓ No dangerous permissions detected[/bold green]")
    
    # SDK Issues
    if hasattr(report, 'sdk_issues') and report.sdk_issues:
        console.print(f"\n[bold yellow]⚠️ SDK Issues:[/bold yellow]")
        for issue in report.sdk_issues:
            console.print(f"  • {issue}")
    
    # Risk level
    risk_color = {
        "HIGH": "red",
        "MEDIUM": "yellow",
        "LOW": "green"
    }.get(report.risk_level, "white")
    
    console.print(f"\n[bold {risk_color}]⚠️ RISK LEVEL: {report.risk_level} (Score: {report.risk_score}/100)[/bold {risk_color}]")
    
    if report.insecure_urls:
        console.print(f"\n[bold red]⚠️ INSECURE URLs ({len(report.insecure_urls)}):[/bold red]")
        for url in report.insecure_urls[:10]:
            console.print(f"  • {url}")
    
    # Recommendations
    if hasattr(report, 'recommendations') and report.recommendations:
        console.print(f"\n[bold #C9962E]💡 Recommendations:[/bold #C9962E]")
        for rec in report.recommendations:
            console.print(f"  • {rec}")


def _display_scan_summary(full_report):
    """Display scan summary."""
    # Calculate security score (inverse of risk percentage)
    if full_report.total_apps > 0:
        high_risk_pct = (full_report.high_risk_apps / full_report.total_apps) * 100
        security_score = max(0, 100 - int(high_risk_pct * 1.5))
    else:
        security_score = 0
    
    console.print(Panel(
        f"[bold #C9962E]📊 Scan Summary[/bold #C9962E]\n"
        f"[bold]Total Apps Scanned:[/bold] {full_report.total_apps}\n"
        f"[bold red]High Risk:[/bold red] {full_report.high_risk_apps}\n"
        f"[bold yellow]Medium Risk:[/bold yellow] {full_report.medium_risk_apps}\n"
        f"[bold green]Low Risk:[/bold green] {full_report.low_risk_apps}\n\n"
        f"[bold]Device Security Score:[/bold] {security_score}/100",
        border_style="#C9962E"
    ))


def _display_high_risk_apps(full_report):
    """Display high-risk apps."""
    high_risk = [a for a in full_report.apps if a.risk_level == "HIGH"]
    
    if high_risk:
        console.print(f"\n[bold red]⚠️ HIGH RISK APPS ({len(high_risk)}):[/bold red]\n")
        table = Table(box=box.ROUNDED)
        table.add_column("App", style="#C9962E")
        table.add_column("Package", style="green")
        table.add_column("Risk Score", style="red")
        
        for app in high_risk[:10]:
            table.add_row(
                app.app_name,
                app.package_name,
                str(app.risk_score)
            )
        
        console.print(table)
    else:
        console.print(f"\n[green]✓ No high-risk apps detected[/green]")


def main():
    """Main entry point."""
    # Clear terminal for fresh start
    os.system('cls' if os.name == 'nt' else 'clear')

    # Run auto-setup to check/install required tools
    console.print("[bold #C9962E]Initializing V Scanner...[/bold #C9962E]")
    if not check_and_setup():
        console.print("[yellow]⚠️  Some setup issues detected, but trying to continue...[/yellow]")

    # Check all dependencies before starting
    check_all_dependencies()

    # Clear screen completely before banner (Important!)
    time.sleep(0.5)  # Small delay to ensure output completes
    os.system('cls' if os.name == 'nt' else 'clear')

    # Display beautiful banner
    print_gradient_banner()

    # Run startup animation
    print_startup_animation()

    # Configure ADB
    console.print("\n[#C9962E]⚙️  Configuring Android Debug Bridge...[/#C9962E]")
    adb_result = find_adb()

    if not adb_result:
        print_error_message("❌ ADB Configuration Failed", "Could not setup or find ADB")
        sys.exit(1)

    console.print(f"[green]✓ ADB ready: {adb_result}[/green]")

    # Scan for Android devices
    console.print("\n[#C9962E]🔍 Scanning for Android devices...[/#C9962E]\n")

    devices = get_available_devices()

    if not devices:
        print_warning_message(
            "⚠️ No Devices Detected",
            "Please ensure:\n"
            "• USB debugging is enabled on your device\n"
            "• Device is physically connected via USB\n"
            "• Tap 'Allow' when prompted on device\n"
            "• ADB is properly installed\n\n"
            "You can still use Demo Mode to see how the scanner works"
        )
        current_device = None
    elif len(devices) == 1:
        # Auto-select if only one device
        current_device = devices[0]
        console.print(f"[green]✓ Auto-selected device: {current_device}[/green]\n")
    else:
        # Ask user to select if multiple devices
        console.print(f"[green]✓ Found {len(devices)} device(s)[/green]\n")
        current_device = select_device()
        if not current_device:
            current_device = None

    device_info_shown = False

    while True:
        if current_device:
            console.print(f"\n[bold green]📱 Device: {current_device}[/bold green]\n")

            # Display device info only once when device is first selected
            if not device_info_shown:
                display_device_info_panel(current_device)
                device_info_shown = True
        
        menu_choice = main_menu()
        
        if menu_choice == "list":
            if not current_device:
                console.print("[yellow]⚠️ No device selected. Please select a device.[/yellow]")
                current_device = select_device()
                if not current_device:
                    continue
                device_info_shown = False
            list_apps_menu(current_device)
        
        elif menu_choice == "analyze":
            if not current_device:
                console.print("[yellow]⚠️ No device selected. Please select a device.[/yellow]")
                current_device = select_device()
                if not current_device:
                    continue
                device_info_shown = False
            analyze_app_menu(current_device)

        elif menu_choice == "scan":
            if not current_device:
                current_device = select_device()
                if not current_device:
                    continue
                device_info_shown = False
            full_scan_menu(current_device)
        
        elif menu_choice == "admin":
            if not current_device:
                current_device = select_device()
                if not current_device:
                    continue
                device_info_shown = False
            admin_operations_menu(current_device)
        
        elif menu_choice == "sensors":
            if not current_device:
                current_device = select_device()
                if not current_device:
                    continue
                device_info_shown = False
            sensors_menu(current_device)
        
        elif menu_choice == "full_device_info":
            if not current_device:
                console.print("[yellow]⚠️ No device selected. Please select a device.[/yellow]")
                current_device = select_device()
                if not current_device:
                    continue
                device_info_shown = False
            display_full_device_info(current_device)
        
        elif menu_choice == "screen_share":
            if not current_device:
                console.print("[yellow]⚠️ No device selected. Please select a device.[/yellow]")
                current_device = select_device()
                if not current_device:
                    continue
                device_info_shown = False
            screen_share(current_device)
            console.input("[dim]Press Enter to continue...[/dim]")

        elif menu_choice == "forensics":
            if not current_device:
                console.print("[yellow]⚠️ No device selected. Please select a device for forensics.[/yellow]")
                current_device = select_device()
                if not current_device:
                    continue
                device_info_shown = False

            # Create ADB interface for forensics with the resolved adb_result path
            adb_interface = ADBInterface(current_device, adb_path=adb_result)
            show_forensics_menu(adb_interface)

        elif menu_choice == "change_device":
            devices = get_available_devices()
            if not devices:
                console.print("[yellow]⚠️ No devices available[/yellow]")
            else:
                new_device = select_device()
                if new_device:
                    current_device = new_device
                    device_info_shown = False


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        console.print("\n\n[yellow]⚠️ Interrupted by user[/yellow]")
        sys.exit(0)
    except Exception as e:
        console.print(f"\n[red]❌ Error: {e}[/red]")
        sys.exit(1)
